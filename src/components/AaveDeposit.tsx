import { useAccount } from 'wagmi'
import { useState } from 'react'
import { parseUnits, formatUnits, type Hash } from 'viem'
import { createAASmartAccount, sendUserOperation, waitForUserOperation, isGasSponsoredEnabled } from '@/lib/aa'
import { createAaveDepositSupertransaction } from '@/lib/aave'
import { USDC_ADDRESS } from '@/config/constants'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
export function AaveDeposit() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isDepositing, setIsDepositing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)

  function toReadableError(err: unknown): string {
    const raw = (err as any)?.message || String(err)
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

    // 2) 余额校验（USDC / ETH）
    const [usdcBal, ethBal] = await Promise.all([
      getUsdcBalance(sca as `0x${string}`),
      getBalance(sca as `0x${string}`),
    ])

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

      // Step 4: Send user operation
      console.log('Sending user operation...')
      const userOpHash = await sendUserOperation(smartAccount, calls)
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

  if (!isConnected) {
    return null
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Aave V3 Deposit (Supertransaction)</h2>

      <div className="space-y-4">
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

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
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
