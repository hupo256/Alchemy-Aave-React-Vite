import { useAccount } from 'wagmi'
import { useState, useEffect } from 'react'
import { parseUnits, formatUnits, type Hash } from 'viem'
import { createAASmartAccount, createAASmartAccountUnsponsored, sendUserOperation, waitForUserOperation } from '@/lib/aa'
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS, AAVE_V3_POOL_ADDRESS } from '@/config/constants'
import {
  useAaAddress,
  useUsdcBalance,
  useDaiBalance,
  useLinkBalance,
  useVariableDebtUsdcBalance,
  useVariableDebtDaiBalance,
  useVariableDebtLinkBalance,
  useVariableDebtEthBalance,
} from '@/lib/queries'
import { AAVE_POOL_ABI } from '@/contracts/abis'
import { encodeFunctionData } from 'viem'
import { getBalance } from '@/lib/balance'
import { buildApproveCall } from '@/lib/erc20'
import { UI } from '@/common/uiText'
import { etherscanTx } from '@/common/urls'

/**
 * AaveRepay - Aave 还款组件
 *
 * 功能：
 * - 支持还款 USDC、DAI、LINK、WETH
 * - 显示当前债务信息
 * - 使用 Paymaster 赞助 Gas
 */
export function AaveRepay() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isRepaying, setIsRepaying] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusLog, setStatusLog] = useState<string[]>([])
  const [selectedToken, setSelectedToken] = useState<'USDC' | 'DAI' | 'LINK' | 'WETH'>('USDC')
  const [aaWeth, setAaWeth] = useState<bigint | null>(null)

  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  // 钱包余额
  const { data: aaUsdc, refetch: refetchUsdc } = useUsdcBalance(scaAddress)
  const { data: aaDai, refetch: refetchDai } = useDaiBalance(scaAddress)
  const { data: aaLink, refetch: refetchLink } = useLinkBalance(scaAddress)

  // 债务余额
  const { data: debtUsdc, refetch: refetchDebtUsdc } = useVariableDebtUsdcBalance(scaAddress)
  const { data: debtDai, refetch: refetchDebtDai } = useVariableDebtDaiBalance(scaAddress)
  const { data: debtLink, refetch: refetchDebtLink } = useVariableDebtLinkBalance(scaAddress)
  const { data: debtWeth, refetch: refetchDebtWeth } = useVariableDebtEthBalance(scaAddress)

  // 加载 WETH 余额
  useEffect(() => {
    if (scaAddress) {
      getBalance(scaAddress as `0x${string}`, WETH_ADDRESS as `0x${string}`)
        .then(setAaWeth)
        .catch(() => setAaWeth(null))
    }
  }, [scaAddress])

  // 获取当前选择的代币信息
  const currentTokenAddress =
    selectedToken === 'USDC' ? USDC_ADDRESS : selectedToken === 'DAI' ? DAI_ADDRESS : selectedToken === 'LINK' ? LINK_ADDRESS : WETH_ADDRESS
  const currentTokenBalance =
    selectedToken === 'USDC' ? aaUsdc : selectedToken === 'DAI' ? aaDai : selectedToken === 'LINK' ? aaLink : aaWeth
  const currentTokenDebt =
    selectedToken === 'USDC' ? debtUsdc : selectedToken === 'DAI' ? debtDai : selectedToken === 'LINK' ? debtLink : debtWeth
  const currentTokenDecimals = selectedToken === 'USDC' ? 6 : 18

  // 手动刷新余额
  const toRefreshBalance = async () => {
    await Promise.all([
      refetchUsdc(),
      refetchDai(),
      refetchLink(),
      refetchDebtUsdc(),
      refetchDebtDai(),
      refetchDebtLink(),
      refetchDebtWeth(),
    ])
    // 重新加载 WETH 余额
    if (scaAddress) {
      const wethBalance = await getBalance(scaAddress as `0x${string}`, WETH_ADDRESS as `0x${string}`)
      setAaWeth(wethBalance)
    }
  }

  // 添加日志
  const addLog = (message: string) => {
    console.log(`[AaveRepay] ${message}`)
    setStatusLog((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  // 清空日志
  const clearLogs = () => {
    setStatusLog([])
  }

  // 主还款逻辑
  async function handleRepay() {
    if (!eoaAddress || !amount || !scaAddress) return

    setIsRepaying(true)
    setError(null)
    setTxHash(null)
    clearLogs()

    try {
      addLog('开始还款流程...')

      // Step 1: 创建智能账户
      addLog('创建智能账户...')
      let smartAccount = await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address
      let usedPaymaster = true

      if (!smartAccountAddress) {
        throw new Error('无法获取智能账户地址')
      }

      addLog(`智能账户地址: ${smartAccountAddress}`)

      // Step 2: 准备还款参数
      const amountWei = parseUnits(amount, currentTokenDecimals)
      addLog(`准备还款 ${amount} ${selectedToken}`)

      // Step 3: 构建授权调用
      addLog('准备批处理交易（授权 + 还款）...')
      const approveCall = buildApproveCall(currentTokenAddress as `0x${string}`, AAVE_V3_POOL_ADDRESS as `0x${string}`, amountWei)

      // Step 4: 构建 Aave 还款调用
      // repay(address asset, uint256 amount, uint256 interestRateMode, address onBehalfOf)
      // interestRateMode: 2 = Variable (可变利率)
      const repayData = encodeFunctionData({
        abi: AAVE_POOL_ABI,
        functionName: 'repay',
        args: [currentTokenAddress as `0x${string}`, amountWei, 2n, smartAccountAddress as `0x${string}`],
      })

      const calls = [
        {
          to: approveCall.to as `0x${string}`,
          data: approveCall.data,
        },
        {
          to: AAVE_V3_POOL_ADDRESS as `0x${string}`,
          data: repayData,
        },
      ]

      // Step 5: 尝试使用 Paymaster 执行批量还款
      let finalTxHash: Hash
      try {
        addLog('执行批处理还款（使用 Paymaster 赞助 Gas）...')
        const batchHash = await sendUserOperation(smartAccount, calls)
        finalTxHash = await waitForUserOperation(smartAccount, batchHash)
      } catch (paymasterError) {
        const errorMsg = paymasterError instanceof Error ? paymasterError.message : String(paymasterError)

        // 检查是否是 Paymaster 配额超限错误
        if (errorMsg.includes('Policy') && errorMsg.includes('exceeded')) {
          addLog('⚠️ Paymaster 配额已用完，切换到用户自付 Gas 模式...')

          // 重新创建不使用 Paymaster 的智能账户
          smartAccount = await createAASmartAccountUnsponsored(eoaAddress)
          usedPaymaster = false

          addLog('执行批处理还款（用户自付 Gas）...')
          const batchHash = await sendUserOperation(smartAccount, calls)
          finalTxHash = await waitForUserOperation(smartAccount, batchHash)
        } else {
          // 其他错误直接抛出
          throw paymasterError
        }
      }

      setTxHash(finalTxHash)
      setAmount('')
      addLog(`✅ 还款成功！交易哈希: ${finalTxHash}`)
      if (!usedPaymaster) {
        addLog('💡 本次交易使用了您账户的 ETH 支付 Gas 费用')
      }

      // 刷新余额
      toRefreshBalance()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)

      // 友好化错误信息
      let friendlyError = errorMessage
      if (errorMessage.includes('insufficient balance')) {
        friendlyError = '还款失败：余额不足。'
      } else if (errorMessage.includes('User rejected')) {
        friendlyError = '用户取消了交易'
      } else if (errorMessage.includes('execution reverted')) {
        friendlyError = '交易执行失败：请检查余额和债务金额。'
      }

      setError(friendlyError)
      addLog(`❌ 错误: ${friendlyError}`)
    } finally {
      setIsRepaying(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 还款表单卡片 */}
      <div className="bg-[#1a1f2e] rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-100">偿还 Aave 债务</h2>
            <p className="text-sm text-gray-400 mt-1">使用 Paymaster 免 Gas 费用</p>
          </div>
          {selectedToken && (
            <span className="px-4 py-2 bg-green-900/30 text-green-400 border border-green-700 text-sm font-semibold rounded-lg">
              {selectedToken}
            </span>
          )}
        </div>

        {!isConnected && (
          <div className="text-center py-8">
            <h3 className="text-xl font-semibold text-gray-100 mb-2">请先连接钱包</h3>
          </div>
        )}

        {isConnected && (
          <div className="space-y-5">
            {/* 代币选择 */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-100">选择还款资产</label>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { token: 'USDC' as const, balance: aaUsdc, debt: debtUsdc, decimals: 6, bgColor: 'bg-blue-100' },
                  { token: 'DAI' as const, balance: aaDai, debt: debtDai, decimals: 18, bgColor: 'bg-yellow-100' },
                  { token: 'LINK' as const, balance: aaLink, debt: debtLink, decimals: 18, bgColor: 'bg-blue-200' },
                  { token: 'WETH' as const, balance: aaWeth, debt: debtWeth, decimals: 18, bgColor: 'bg-purple-100' },
                ].map(({ token, balance, debt, decimals, bgColor }) => (
                  <button
                    key={token}
                    onClick={() => setSelectedToken(token)}
                    disabled={isRepaying}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedToken === token
                        ? 'border-green-500 bg-green-900/30 scale-105'
                        : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 ${bgColor} rounded-full flex items-center justify-center font-semibold text-sm`}>
                        {token}
                      </div>
                      <div className="text-left flex-1">
                        <div className={`font-semibold ${selectedToken === token ? 'text-green-400' : 'text-gray-100'}`}>{token}</div>
                        <div className="text-xs text-gray-400">
                          余额: {balance != null ? parseFloat(formatUnits(balance, decimals)).toFixed(decimals === 6 ? 2 : 4) : '--'}
                        </div>
                        <div className="text-xs font-semibold text-red-600">
                          债务: {debt != null ? parseFloat(formatUnits(debt, decimals)).toFixed(decimals === 6 ? 2 : 4) : '0.00'}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 还款金额输入 */}
            <div className="flex items-start justify-between space-y-6 gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-100">还款金额</label>
                <div className="relative">
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 text-lg border-2 border-gray-700 bg-gray-800 text-gray-100 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-900/50 transition-all"
                    disabled={isRepaying}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{selectedToken}</div>
                </div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="text-gray-400">
                    钱包余额:{' '}
                    {currentTokenBalance != null ? parseFloat(formatUnits(currentTokenBalance, currentTokenDecimals)).toFixed(4) : '--'}{' '}
                    {selectedToken}
                  </span>
                  <span className="text-red-600 font-semibold">
                    当前债务:{' '}
                    {currentTokenDebt != null ? parseFloat(formatUnits(currentTokenDebt, currentTokenDecimals)).toFixed(4) : '0.00'}{' '}
                    {selectedToken}
                  </span>
                </div>
                {currentTokenDebt != null && currentTokenDebt > 0n && (
                  <button
                    onClick={() => setAmount(formatUnits(currentTokenDebt, currentTokenDecimals))}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium mt-1"
                  >
                    全部还清
                  </button>
                )}
              </div>

              {/* 还款按钮 */}
              <button
                onClick={handleRepay}
                disabled={isRepaying || !amount || !scaAddress || (currentTokenDebt ?? 0n) === 0n}
                className="w-48 pt-30 bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
              >
                {isRepaying ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    还款中...
                  </span>
                ) : (
                  `偿还 ${selectedToken} 债务`
                )}
              </button>
            </div>
          </div>
        )}

        {/* 状态日志 */}
        {statusLog.length > 0 && (
          <div className="bg-gray-800/50 rounded-xl p-4 space-y-1 max-h-60 overflow-y-auto border border-gray-800 mt-4">
            <div className="font-semibold text-sm mb-2 text-gray-100">执行日志</div>
            {statusLog.map((log, idx) => (
              <div key={idx} className="text-xs text-gray-400 font-mono">
                {log}
              </div>
            ))}
          </div>
        )}

        {/* 成功信息 */}
        {txHash && (
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-5 mt-4">
            <div className="flex items-start gap-3">
              <div className="text-2xl">✅</div>
              <div className="flex-1">
                <p className="text-green-800 font-semibold text-lg">还款成功！</p>
                <p className="text-sm text-green-700 mt-2 break-all font-mono">{txHash}</p>
                <a
                  href={etherscanTx(txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium mt-3"
                >
                  {UI.VIEW_ON_ETHERSCAN}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* 错误信息 */}
        {error && (
          <div className="bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-xl p-5 mt-4">
            <div className="flex items-start gap-3">
              <div className="text-2xl">❌</div>
              <div className="flex-1">
                <p className="text-red-800 font-semibold text-lg">还款失败</p>
                <p className="text-sm text-red-700 mt-2">{error}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 使用说明 */}
      <div className="bg-gradient-to-br from-green-900/30 to-emerald-900/30 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">💡</span>
          <h3 className="font-semibold text-gray-100">还款说明</h3>
        </div>
        <ul className="text-sm text-gray-400 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-green-400 mt-0.5">•</span>
            <span>还款前请确保智能账户有足够的代币余额</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">•</span>
            <span>可以选择部分还款或全部还清</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">•</span>
            <span>还款会立即提升您的健康因子</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">•</span>
            <span>债务包含累积的利息，实际还款金额可能略高于初始借款</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">•</span>
            <span>全部还清后可以提取更多抵押品</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
