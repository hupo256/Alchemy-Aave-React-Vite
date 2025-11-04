import { useAccount } from 'wagmi'
import { useState } from 'react'
import { parseUnits, formatUnits, type Hash } from 'viem'
import {
  createAASmartAccount,
  createAASmartAccountUnsponsored,
  sendUserOperation,
  waitForUserOperation,
  isGasSponsoredEnabled,
} from '@/lib/aa'
import { createAaveDepositSupertransaction } from '@/lib/aave'
import { USDC_ADDRESS, AAVE_V3_POOL_ADDRESS } from '@/config/constants'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
import { buildApproveCall, MAX_UINT256 } from '@/lib/erc20'
import { useAaAddress, useAllowanceUSDC, useInvalidate, useUsdcBalance, useEthBalance } from '@/lib/queries'
export function AaveDeposit() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isDepositing, setIsDepositing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const { data: allowance, isFetching: isAllowLoading } = useAllowanceUSDC(scaAddress)
  const { data: aaUsdc } = useUsdcBalance(scaAddress)
  const { data: aaEth } = useEthBalance(scaAddress)
  const invalidate = useInvalidate()

  function toReadableError(err: unknown): string {
    const raw =
      typeof err === 'object' && err && 'message' in err ? String((err as { message?: string }).message) : String(err)
    if (raw.includes('execution reverted')) {
      return '链上模拟失败（execution reverted）：请检查 AA ETH 余额、USDC 余额/小数位与合约地址是否正确。若未启用 Paymaster，请为 AA 充值少量 ETH。'
    }
    if (raw.includes('eth_estimateUserOperationGas')) {
      return '无法估算 UserOperation 的 gas：常见为余额不足或参数错误。'
    }
    return raw
  }

  async function preflightChecks(sca: `0x${string}`, amountStr: string) {
    // 1) 金额校验
    const parsed = parseUnits(amountStr, 6)
    if (parsed <= 0n) {
      throw new Error('金额必须大于 0')
    }

    // 2) 余额校验（USDC / ETH）优先用缓存，缺失时即时查询
    const usdcBal = aaUsdc ?? (await getUsdcBalance(sca as `0x${string}`))
    const ethBal = aaEth ?? (await getBalance(sca as `0x${string}`))

    if (usdcBal < parsed) {
      throw new Error(`USDC 余额不足：当前 ${Number(usdcBal) / 1e6} USDC，拟存入 ${Number(parsed) / 1e6} USDC。`)
    }

    // 未启用赞助时，建议 AA 至少持有 0.002 ETH
    if (!isGasSponsoredEnabled()) {
      const min = parseUnits('0.002', 18)
      if (ethBal < min) {
        throw new Error(
          `AA ETH 余额过低：当前 ${formatUnits(ethBal, 18)} ETH，建议 ≥ ${formatUnits(min, 18)} ETH，或启用 Paymaster。`
        )
      }
    }

    return parsed
  }

  // 以上改为使用 React Query 共享缓存

  async function handleApprove(max: boolean) {
    if (!eoaAddress || !scaAddress) return
    setError(null)
    try {
      const client = await createAASmartAccount(eoaAddress)
      const value = max ? MAX_UINT256 : 0n
      // 如未启用赞助，再做一次 ETH 余额建议校验
      if (!isGasSponsoredEnabled()) {
        const eth = await getBalance(scaAddress)
        const min = parseUnits('0.002', 18)
        if (eth < min) throw new Error('AA ETH 过低，授权操作可能失败，请为 AA 充值或启用 Paymaster')
      }
      const call = buildApproveCall(USDC_ADDRESS, AAVE_V3_POOL_ADDRESS, value)
      const userOpHash = await sendUserOperation(client, [{ to: call.to as `0x${string}`, data: call.data }])
      await waitForUserOperation(client, userOpHash)
      // 成功后刷新缓存
      invalidate.allowanceUSDC(scaAddress)
    } catch (err) {
      setError(toReadableError(err))
    } finally {
      // no-op
    }
  }

  async function handleDeposit() {
    if (!eoaAddress || !amount) return

    setIsDepositing(true)
    setError(null)
    setTxHash(null)

    try {
      // Step 1: Create smart account
      const smartAccount = await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address

      if (!smartAccountAddress) {
        throw new Error('Failed to get smart account address')
      }

      // Step 2: 前置检查（金额/余额/ETH）并得到标准化金额
      const amountInWei = await preflightChecks(smartAccountAddress, amount)

      // Step 3: Create supertransaction (approve + deposit)
      const calls = createAaveDepositSupertransaction(USDC_ADDRESS, amountInWei, smartAccountAddress)
      const approveCall = calls[0]
      const depositCall = calls[1]

      // Step 4: Send user operation（若赞助失败则自动回退到自付 gas）
      console.log('Sending user operation...')
      let userOpHash: Hash
      try {
        userOpHash = await sendUserOperation(smartAccount, calls)
      } catch (err) {
        const msg = (err as unknown as { message?: string })?.message || ''
        const isPaymasterFail = msg.includes('alchemy_requestGasAndPaymasterAndData') || msg.includes('paymaster')
        const isSimRevert = msg.includes('execution reverted') || msg.includes('eth_estimateUserOperationGas')

        if (isPaymasterFail) {
          console.warn('Paymaster 赞助失败，回退为自付 gas 路径重试...')
          // 再做一次 ETH 余额检查
          await preflightChecks(smartAccountAddress, amount)
          const unsponsored = await createAASmartAccountUnsponsored(eoaAddress)
          try {
            userOpHash = await sendUserOperation(unsponsored, calls)
          } catch (err2) {
            const msg2 = (err2 as unknown as { message?: string })?.message || ''
            const isSimRevert2 = msg2.includes('execution reverted') || msg2.includes('eth_estimateUserOperationGas')
            if (isSimRevert2) {
              console.warn('超级交易模拟失败，降级为两步交易（先授权，再存款）...')
              // 两步执行：Approve -> Deposit
              const u1 = await sendUserOperation(unsponsored, [approveCall])
              await waitForUserOperation(unsponsored, u1)
              invalidate.allowanceUSDC(smartAccountAddress)
              userOpHash = await sendUserOperation(unsponsored, [depositCall])
            } else {
              throw err2
            }
          }
        } else if (isSimRevert) {
          console.warn('超级交易模拟失败，降级为两步交易（先授权，再存款）...')
          // 两步执行：Approve -> Deposit（保持当前 client）
          const u1 = await sendUserOperation(smartAccount, [approveCall])
          await waitForUserOperation(smartAccount, u1)
          invalidate.allowanceUSDC(smartAccountAddress)
          userOpHash = await sendUserOperation(smartAccount, [depositCall])
        } else {
          throw err
        }
      }
      console.log('UserOp hash:', userOpHash)

      // Step 5: Wait for transaction
      console.log('Waiting for transaction...')
      const txHash = await waitForUserOperation(smartAccount, userOpHash)
      console.log('Transaction hash:', txHash)

      setTxHash(txHash)
      setAmount('')
    } catch (err) {
      console.error('Deposit failed:', err)
      setError(toReadableError(err))
    } finally {
      setIsDepositing(false)
    }
  }

  if (!isConnected) return null

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Aave V3 Deposit (Supertransaction)</h2>

      <div className="space-y-4">
        {scaAddress && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600">当前 USDC 授权（AA → Aave Pool）</div>
                <div className="font-mono text-base">
                  {isAllowLoading || allowance == null ? '查询中…' : `${Number(allowance) / 1e6} USDC`}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleApprove(true)}
                  disabled={isAllowLoading}
                  className="px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
                >
                  一键授权（Max）
                </button>
                <button
                  onClick={() => handleApprove(false)}
                  disabled={isAllowLoading}
                  className="px-3 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 disabled:bg-gray-300"
                >
                  重置授权（清零）
                </button>
              </div>
            </div>
            <div className="text-xs text-gray-500 mt-2">* 存款时也会自动处理授权，但你可在此手动预先管理授权额度。</div>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Amount (USDC)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            step="0.01"
            min="0"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isDepositing}
          />
        </div>

        <button
          onClick={handleDeposit}
          disabled={isDepositing || !amount || parseFloat(amount) <= 0}
          className="w-full px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
        >
          {isDepositing ? 'Processing...' : 'Deposit to Aave (1 Transaction)'}
        </button>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 text-sm font-semibold">Error:</p>
            <p className="text-red-700 text-sm mt-1">{error}</p>
          </div>
        )}

        {txHash && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 text-sm font-semibold mb-2">✅ Deposit Successful!</p>
            <p className="text-xs text-gray-600 mb-1">Transaction Hash:</p>
            <a
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-mono break-all text-blue-600 hover:text-blue-800 underline"
            >
              {txHash}
            </a>
          </div>
        )}

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm hidden">
          <p className="font-semibold text-yellow-800 mb-2">📝 工作原理：</p>
          <ol className="list-decimal list-inside space-y-1 text-yellow-700">
            <li>授权 Aave 资金池使用 USDC</li>
            <li>将 USDC 存入 Aave V3 资金池</li>
            <li>两个操作打包在单个 UserOperation 中</li>
          </ol>
          <p className="mt-2 text-xs text-yellow-600">确保你的智能账户在 Sepolia 测试网上有 USDC 代币！</p>
        </div>
      </div>
    </div>
  )
}
