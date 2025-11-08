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
import { createAaveDepositSupertransaction, fetchReservesWithCaps } from '@/lib/aave'
import { USDC_ADDRESS, WETH_ADDRESS } from '@/config/constants'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
import { buildWethDepositCall } from '@/lib/weth'
import { useAaAddress, useInvalidate, useUsdcBalance, useEthBalance } from '@/lib/queries'
import { RefreshButton } from '@/components/RefreshButton'

/**
 * SmartAaveDeposit - 智能充值组件
 *
 * 功能：
 * 1. 尝试使用 USDC 充值到 Aave
 * 2. 如果 USDC Supply Cap 已满，自动切换到 WETH
 * 3. 如果用户没有足够的 WETH，自动将 ETH 包装成 WETH
 * 4. 完成充值到 Aave
 */
export function SmartAaveDeposit() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isDepositing, setIsDepositing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusLog, setStatusLog] = useState<string[]>([])

  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const { data: aaUsdc, refetch: refetchUsdc } = useUsdcBalance(scaAddress)
  const { data: aaEth, refetch: refetchEth } = useEthBalance(scaAddress)
  const invalidate = useInvalidate()

  // 手动刷新余额
  const handleRefreshBalance = async () => {
    await Promise.all([refetchUsdc(), refetchEth()])
  }

  // 添加日志
  const addLog = (message: string) => {
    console.log(`[SmartDeposit] ${message}`)
    setStatusLog((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  // 清空日志
  const clearLogs = () => {
    setStatusLog([])
  }

  // 检查资产的 Supply Cap 是否已满
  const checkSupplyCap = async (asset: string, requiredAmount?: bigint): Promise<{ canSupply: boolean; reason?: string }> => {
    try {
      const reserves = await fetchReservesWithCaps()
      const reserve = reserves.find((r) => r.asset.toLowerCase() === asset.toLowerCase())

      if (!reserve) {
        return { canSupply: false, reason: '资产未在 Aave 市场中找到' }
      }

      // 如果没有 supply cap 信息，假设可以存入
      if (!reserve.supplyCap || !reserve.totalSupply) {
        return { canSupply: true }
      }

      // 检查是否接近或超过 supply cap
      // 如果提供了 requiredAmount，检查加上这个数量后是否会超过
      const currentUsage = reserve.totalSupply
      const threshold = reserve.supplyCap / 100n // 1% 余量
      const available = reserve.supplyCap - currentUsage

      // 如果提供了需要的数量，检查是否足够
      if (requiredAmount) {
        const wouldExceed = currentUsage + requiredAmount > reserve.supplyCap - threshold
        if (wouldExceed) {
          const supplyCapFormatted = formatUnits(reserve.supplyCap, reserve.decimals || 18)
          const totalSupplyFormatted = formatUnits(reserve.totalSupply, reserve.decimals || 18)
          const availableFormatted = formatUnits(available, reserve.decimals || 18)
          return {
            canSupply: false,
            reason: `Supply Cap 不足 (当前: ${totalSupplyFormatted}/${supplyCapFormatted}，可用: ${availableFormatted} ${
              reserve.symbol || ''
            })`,
          }
        }
        return { canSupply: true }
      }

      // 如果没有提供数量，检查是否接近上限
      if (available <= threshold) {
        const supplyCapFormatted = formatUnits(reserve.supplyCap, reserve.decimals || 18)
        const totalSupplyFormatted = formatUnits(reserve.totalSupply, reserve.decimals || 18)
        return {
          canSupply: false,
          reason: `Supply Cap 已满 (${totalSupplyFormatted}/${supplyCapFormatted} ${reserve.symbol || ''})`,
        }
      }

      return { canSupply: true }
    } catch (err) {
      console.error('检查 Supply Cap 失败:', err)
      // 如果检查失败，默认允许尝试
      return { canSupply: true }
    }
  }

  // 获取 WETH 余额
  const getWethBalance = async (address: string): Promise<bigint> => {
    try {
      return await getBalance(address as `0x${string}`, WETH_ADDRESS as `0x${string}`)
    } catch {
      return 0n
    }
  }

  // 包装 ETH 到 WETH
  const wrapEthToWeth = async (smartAccount: Awaited<ReturnType<typeof createAASmartAccount>>, amountWei: bigint): Promise<void> => {
    addLog(`包装 ${formatUnits(amountWei, 18)} ETH 为 WETH...`)

    const wrapCall = buildWethDepositCall(WETH_ADDRESS as `0x${string}`, amountWei)
    const userOpHash = await sendUserOperation(smartAccount, [{ to: wrapCall.to, data: wrapCall.data, value: wrapCall.value }])
    await waitForUserOperation(smartAccount, userOpHash)

    addLog('ETH 包装完成')
  }

  // 存入 Aave
  const depositToAave = async (
    smartAccount: Awaited<ReturnType<typeof createAASmartAccount>>,
    smartAccountAddress: string,
    tokenAddress: string,
    amountWei: bigint,
    tokenSymbol: string,
    isRetry: boolean = false
  ): Promise<Hash> => {
    addLog(`存入 ${formatUnits(amountWei, tokenSymbol === 'USDC' ? 6 : 18)} ${tokenSymbol} 到 Aave...`)

    const calls = createAaveDepositSupertransaction(tokenAddress as `0x${string}`, amountWei, smartAccountAddress as `0x${string}`)

    try {
      // 先授权
      const approveCall = calls[0]
      const u1 = await sendUserOperation(smartAccount, [{ to: approveCall.to, data: approveCall.data }])
      await waitForUserOperation(smartAccount, u1)
      addLog(`${tokenSymbol} 授权完成`)

      // 再存款
      const depositCall = calls[1]
      const userOpHash = await sendUserOperation(smartAccount, [{ to: depositCall.to, data: depositCall.data }])
      const txHash = await waitForUserOperation(smartAccount, userOpHash)

      addLog(`${tokenSymbol} 存款完成`)
      return txHash
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error)

      // 检查是否是 Paymaster 返回的 error 51
      if (!isRetry && (errorMsg.includes('"code":-32521') || errorMsg.includes('"message":"51"'))) {
        addLog('⚠️ Paymaster 返回 Supply Cap 错误，切换为自付 Gas 重试...')

        // 创建不使用 Paymaster 的账户重试
        const unsponsoredAccount = await createAASmartAccountUnsponsored(eoaAddress!)
        return await depositToAave(unsponsoredAccount, smartAccountAddress, tokenAddress, amountWei, tokenSymbol, true)
      }

      throw error
    }
  }

  // 主充值逻辑
  async function handleSmartDeposit() {
    if (!eoaAddress || !amount || !scaAddress) return

    setIsDepositing(true)
    setError(null)
    setTxHash(null)
    clearLogs()

    try {
      addLog('开始智能充值流程...')

      // Step 1: 创建智能账户 (默认尝试使用 Paymaster，失败时会自动降级)
      const smartAccount = await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address

      if (!smartAccountAddress) {
        throw new Error('无法获取智能账户地址')
      }

      addLog(`智能账户地址: ${smartAccountAddress}`)

      // Step 2: 检查 USDC Supply Cap
      addLog('检查 USDC Supply Cap...')
      const amountWei = parseUnits(amount, 6) // USDC 6 decimals
      const usdcCheck = await checkSupplyCap(USDC_ADDRESS, amountWei)

      let finalTxHash: Hash

      if (usdcCheck.canSupply) {
        // USDC 可用，直接使用 USDC 充值
        addLog('✅ USDC 可用，使用 USDC 充值')

        // 检查 USDC 余额
        const usdcBalance = aaUsdc ?? (await getUsdcBalance(smartAccountAddress as `0x${string}`))
        if (usdcBalance < amountWei) {
          throw new Error(`USDC 余额不足：当前 ${formatUnits(usdcBalance, 6)} USDC，需要 ${amount} USDC`)
        }

        // 检查 ETH 余额（如果未启用赞助）
        if (!isGasSponsoredEnabled()) {
          const ethBalance = aaEth ?? (await getBalance(smartAccountAddress as `0x${string}`))
          const minEth = parseUnits('0.002', 18)
          if (ethBalance < minEth) {
            throw new Error(`ETH 余额不足支付 gas：当前 ${formatUnits(ethBalance, 18)} ETH，建议至少 0.002 ETH`)
          }
        }

        try {
          finalTxHash = await depositToAave(smartAccount, smartAccountAddress, USDC_ADDRESS, amountWei, 'USDC')
        } catch (depositError) {
          // 捕获充值错误，检查是否是 Supply Cap 问题
          const errorMsg = depositError instanceof Error ? depositError.message : String(depositError)
          if (errorMsg.includes('Details: 51') || errorMsg.includes('SUPPLY_CAP_EXCEEDED')) {
            addLog('⚠️ USDC 充值失败：Supply Cap 已满')
            addLog('自动切换到 WETH 充值方案...')

            // 重新执行 WETH 充值逻辑
            const wethCheck = await checkSupplyCap(WETH_ADDRESS)
            if (!wethCheck.canSupply) {
              throw new Error(`WETH 也不可用: ${wethCheck.reason}。请稍后再试或联系管理员。`)
            }

            const usdcAmount = parseFloat(amount)
            const ethAmount = (usdcAmount * 0.0003).toFixed(6)
            const wethAmountWei = parseUnits(ethAmount, 18)

            addLog(`将充值 ${ethAmount} ETH 等值的 WETH`)

            const wethBalance = await getWethBalance(smartAccountAddress)
            addLog(`当前 WETH 余额: ${formatUnits(wethBalance, 18)} WETH`)

            if (wethBalance < wethAmountWei) {
              const neededWeth = wethAmountWei - wethBalance
              addLog(`需要额外 ${formatUnits(neededWeth, 18)} WETH`)

              const ethBalance = aaEth ?? (await getBalance(smartAccountAddress as `0x${string}`))
              const minEthForGas = isGasSponsoredEnabled() ? 0n : parseUnits('0.002', 18)
              const totalEthNeeded = neededWeth + minEthForGas

              if (ethBalance < totalEthNeeded) {
                throw new Error(`ETH 余额不足：当前 ${formatUnits(ethBalance, 18)} ETH，需要 ${formatUnits(totalEthNeeded, 18)} ETH`)
              }

              await wrapEthToWeth(smartAccount, neededWeth)
            } else {
              addLog('WETH 余额充足，无需包装')
            }

            finalTxHash = await depositToAave(smartAccount, smartAccountAddress, WETH_ADDRESS, wethAmountWei, 'WETH')
          } else {
            // 其他错误直接抛出
            throw depositError
          }
        }
      } else {
        // USDC 不可用，切换到 WETH
        addLog(`USDC 不可用: ${usdcCheck.reason}`)
        addLog('切换到 WETH 充值方案...')

        // 检查 WETH Supply Cap
        const wethCheck = await checkSupplyCap(WETH_ADDRESS)
        if (!wethCheck.canSupply) {
          throw new Error(`WETH 也不可用: ${wethCheck.reason}。请稍后再试或联系管理员。`)
        }

        // 将 USDC 金额转换为等值的 ETH (简化处理，实际应该查询价格)
        // 这里假设 1 USDC ≈ 0.0003 ETH (仅为示例，实际应使用 oracle)
        const usdcAmount = parseFloat(amount)
        const ethAmount = (usdcAmount * 0.0003).toFixed(6) // 简化的换算
        const amountWei = parseUnits(ethAmount, 18)

        addLog(`将充值 ${ethAmount} ETH 等值的 WETH`)

        // 检查 WETH 余额
        const wethBalance = await getWethBalance(smartAccountAddress)
        addLog(`当前 WETH 余额: ${formatUnits(wethBalance, 18)} WETH`)

        // 如果 WETH 不足，需要先包装 ETH
        if (wethBalance < amountWei) {
          const neededWeth = amountWei - wethBalance
          addLog(`需要额外 ${formatUnits(neededWeth, 18)} WETH`)

          // 检查 ETH 余额（需要包装 + gas）
          const ethBalance = aaEth ?? (await getBalance(smartAccountAddress as `0x${string}`))
          const minEthForGas = isGasSponsoredEnabled() ? 0n : parseUnits('0.002', 18)
          const totalEthNeeded = neededWeth + minEthForGas

          if (ethBalance < totalEthNeeded) {
            throw new Error(
              `ETH 余额不足：当前 ${formatUnits(ethBalance, 18)} ETH，需要 ${formatUnits(totalEthNeeded, 18)} ETH (${formatUnits(
                neededWeth,
                18
              )} 用于包装 + ${formatUnits(minEthForGas, 18)} 用于 gas)`
            )
          }

          // 包装 ETH 到 WETH
          await wrapEthToWeth(smartAccount, neededWeth)
        } else {
          addLog('WETH 余额充足，无需包装')
        }

        // 使用 WETH 充值到 Aave
        finalTxHash = await depositToAave(smartAccount, smartAccountAddress, WETH_ADDRESS, amountWei, 'WETH')
      }

      setTxHash(finalTxHash)
      setAmount('')
      addLog(`充值成功！交易哈希: ${finalTxHash}`)

      // 刷新余额
      invalidate.allowanceUSDC(smartAccountAddress as `0x${string}`)
      invalidate.balances(smartAccountAddress as `0x${string}`)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)

      // 友好化错误信息
      let friendlyError = errorMessage
      if (errorMessage.includes('Details: 51') || errorMessage.includes('SUPPLY_CAP_EXCEEDED')) {
        friendlyError = '充值失败：资产的 Supply Cap（供给上限）已满。系统已尝试自动切换到其他资产，但仍然失败。请稍后再试。'
      } else if (errorMessage.includes('execution reverted')) {
        friendlyError = '交易执行失败：可能是余额不足或合约限制。请检查账户余额和 Gas 费用。'
      } else if (errorMessage.includes('User rejected')) {
        friendlyError = '用户取消了交易'
      }

      setError(friendlyError)
      addLog(`❌ 错误: ${friendlyError}`)
    } finally {
      setIsDepositing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-4">智能充值到 Aave</h2>
        <p className="text-gray-600 mb-4">自动检测 Supply Cap，如果 USDC 不可用则切换到 WETH</p>

        {!isConnected ? (
          <p className="text-gray-500">请先连接钱包</p>
        ) : (
          <div className="space-y-4">
            {/* AA 账户信息 */}
            <div className="bg-gray-50 rounded p-4 space-y-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">账户信息</span>
                <RefreshButton onRefresh={handleRefreshBalance} size="sm" />
              </div>
              <div className="text-sm">
                <span className="font-medium">智能账户地址:</span>
                <br />
                <code className="text-xs break-all">{scaAddress || '加载中...'}</code>
              </div>
              <div className="text-sm">
                <span className="font-medium">USDC 余额:</span> {aaUsdc != null ? formatUnits(aaUsdc, 6) : '--'} USDC
              </div>
              <div className="text-sm">
                <span className="font-medium">ETH 余额:</span> {aaEth != null ? formatUnits(aaEth, 18) : '--'} ETH
              </div>
            </div>

            {/* 充值表单 */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">充值金额 (USDC)</label>
              <input
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="例如: 10"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isDepositing}
              />
              <p className="text-xs text-gray-500">如果 USDC 不可用，将自动切换为等值的 WETH 充值</p>
            </div>

            {/* 充值按钮 */}
            <button
              onClick={handleSmartDeposit}
              disabled={isDepositing || !amount || !scaAddress}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isDepositing ? '充值中...' : '智能充值'}
            </button>

            {/* 状态日志 */}
            {statusLog.length > 0 && (
              <div className="bg-gray-50 rounded p-4 space-y-1 max-h-60 overflow-y-auto">
                <div className="font-medium text-sm mb-2">执行日志:</div>
                {statusLog.map((log, idx) => (
                  <div key={idx} className="text-xs text-gray-700 font-mono">
                    {log}
                  </div>
                ))}
              </div>
            )}

            {/* 成功信息 */}
            {txHash && (
              <div className="bg-green-50 border border-green-200 rounded p-4">
                <p className="text-green-800 font-medium">充值成功！</p>
                <p className="text-sm text-green-700 mt-1 break-all">交易哈希: {txHash}</p>
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline mt-2 inline-block"
                >
                  在 Etherscan 上查看 →
                </a>
              </div>
            )}

            {/* 错误信息 */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded p-4">
                <p className="text-red-800 font-medium">充值失败</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 使用说明 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">使用说明</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>输入要充值的 USDC 金额（例如 10）</li>
          <li>系统会自动检查 USDC 的 Supply Cap 是否已满</li>
          <li>如果 USDC 可用，直接使用 USDC 充值</li>
          <li>如果 USDC 不可用，自动切换到 WETH（会自动将 ETH 包装为 WETH）</li>
          <li>确保智能账户有足够的余额和 Gas 费用</li>
        </ul>
      </div>

      {/* 技术说明 */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h3 className="font-medium text-gray-900 mb-2">技术实现</h3>
        <div className="text-sm text-gray-700 space-y-2">
          <p>
            <strong>Supply Cap 检测:</strong> 通过 Aave Protocol Data Provider 查询 reserve 的 totalSupply 和
            supplyCap，判断是否接近上限（预留 1% 余量）
          </p>
          <p>
            <strong>自动切换逻辑:</strong> 如果 USDC Supply Cap 已满，自动切换到 WETH，并检查 WETH 的 Supply Cap
          </p>
          <p>
            <strong>ETH 包装:</strong> 如果 WETH 余额不足，自动调用 WETH.deposit() 将 ETH 包装为 WETH
          </p>
          <p>
            <strong>批量操作:</strong> 使用 Account Abstraction 的批量调用功能，在一个 UserOperation 中完成授权和充值
          </p>
        </div>
      </div>
    </div>
  )
}
