import { useAccount } from 'wagmi'
import { useState } from 'react'
import { formatUnits, parseUnits, type Hash } from 'viem'
import { createAASmartAccount, sendUserOperation, waitForUserOperation } from '@/lib/aa'
import { createAaveWithdrawCall } from '@/lib/aave'
import { useAaAddress, useAaveLinkBalance, useAaveDaiBalance, useAaveWethBalance, useATokenBalance } from '@/lib/queries'
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS } from '@/config/constants'

export function AaveWithdraw() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  // aToken 余额
  const { data: aLinkBalance, refetch: refetchALink } = useAaveLinkBalance(scaAddress)
  const { data: aDaiBalance, refetch: refetchADai } = useAaveDaiBalance(scaAddress)
  const { data: aWethBalance, refetch: refetchAWeth } = useAaveWethBalance(scaAddress)
  const { data: aUsdcBalance, refetch: refetchAUsdc } = useATokenBalance(scaAddress)

  // 表单状态
  const [amount, setAmount] = useState('')
  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusLog, setStatusLog] = useState<string[]>([])
  const [selectedToken, setSelectedToken] = useState<'USDC' | 'DAI' | 'LINK' | 'WETH'>('USDC')

  // 获取当前选择的代币信息
  const currentTokenAddress =
    selectedToken === 'USDC' ? USDC_ADDRESS : selectedToken === 'DAI' ? DAI_ADDRESS : selectedToken === 'LINK' ? LINK_ADDRESS : WETH_ADDRESS
  const currentTokenBalance =
    selectedToken === 'USDC' ? aUsdcBalance : selectedToken === 'DAI' ? aDaiBalance : selectedToken === 'LINK' ? aLinkBalance : aWethBalance
  const currentTokenDecimals = selectedToken === 'USDC' ? 6 : 18

  // 手动刷新余额
  const toRefreshBalance = async () => {
    await Promise.all([refetchAUsdc(), refetchADai(), refetchALink(), refetchAWeth()])
  }

  // 添加日志
  const addLog = (message: string) => {
    console.log(`[AaveWithdraw] ${message}`)
    setStatusLog((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  // 清空日志
  const clearLogs = () => {
    setStatusLog([])
  }

  async function handleWithdraw() {
    if (!eoaAddress || !amount || !scaAddress) return

    setIsWithdrawing(true)
    setError(null)
    setTxHash(null)
    clearLogs()

    try {
      addLog('开始提现流程...')

      // Step 1: 创建智能账户
      addLog('创建智能账户...')
      const smartAccount = await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address

      if (!smartAccountAddress) {
        throw new Error('无法获取智能账户地址')
      }

      addLog(`智能账户地址: ${smartAccountAddress}`)

      // Step 2: 准备提现参数
      const amountWei = parseUnits(amount, currentTokenDecimals)
      addLog(`准备提现 ${amount} ${selectedToken}`)

      // Step 3: 构建 Aave 提现调用
      addLog('构建 Aave withdraw 调用...')
      const call = createAaveWithdrawCall(currentTokenAddress as `0x${string}`, amountWei, smartAccountAddress as `0x${string}`)

      // Step 4: 发送 UserOperation
      addLog('发送 UserOperation（使用 Paymaster 赞助 Gas）...')
      const uoHash = await sendUserOperation(smartAccount, [call])

      // Step 5: 等待交易确认
      addLog('等待交易确认...')
      const finalTxHash = await waitForUserOperation(smartAccount, uoHash)

      setTxHash(finalTxHash)
      setAmount('')
      addLog(`✅ 提现成功！交易哈希: ${finalTxHash}`)

      // 刷新余额
      toRefreshBalance()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)

      // 友好化错误信息
      let friendlyError = errorMessage
      if (errorMessage.includes('insufficient balance')) {
        friendlyError = '提现失败：余额不足。'
      } else if (errorMessage.includes('User rejected')) {
        friendlyError = '用户取消了交易'
      } else if (errorMessage.includes('execution reverted')) {
        friendlyError = '交易执行失败：请检查可提余额。'
      }

      setError(friendlyError)
      addLog(`❌ 错误: ${friendlyError}`)
    } finally {
      setIsWithdrawing(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 提现表单卡片 */}
      <div className="bg-[#1a1f2e] rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-100">从 Aave 提现资产</h2>
            <p className="text-sm text-gray-400 mt-1">使用 Paymaster 免 Gas 费用</p>
          </div>
          {selectedToken && (
            <span className="px-4 py-2 bg-indigo-900/30 text-indigo-400 border border-indigo-700 text-sm font-semibold rounded-lg">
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
              <label className="block text-sm font-semibold text-gray-100">选择提现资产</label>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { token: 'USDC' as const, balance: aUsdcBalance, decimals: 6, bgColor: 'bg-blue-100' },
                  { token: 'DAI' as const, balance: aDaiBalance, decimals: 18, bgColor: 'bg-yellow-100' },
                  { token: 'LINK' as const, balance: aLinkBalance, decimals: 18, bgColor: 'bg-blue-200' },
                  { token: 'WETH' as const, balance: aWethBalance, decimals: 18, bgColor: 'bg-purple-100' },
                ].map(({ token, balance, decimals, bgColor }) => (
                  <button
                    key={token}
                    onClick={() => setSelectedToken(token)}
                    disabled={isWithdrawing}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedToken === token
                        ? 'border-indigo-500 bg-indigo-900/30 scale-105'
                        : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 ${bgColor} rounded-full flex items-center justify-center font-semibold text-sm`}>
                        {token}
                      </div>
                      <div className="text-left flex-1">
                        <div className={`font-semibold ${selectedToken === token ? 'text-indigo-400' : 'text-gray-100'}`}>{token}</div>
                        <div className="text-xs text-gray-400">
                          可提: {balance != null ? parseFloat(formatUnits(balance, decimals)).toFixed(decimals === 6 ? 2 : 4) : '--'}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 提现金额输入 */}
            <div className="flex items-start justify-between space-y-6 gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-100">提现金额</label>
                <div className="relative">
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 text-lg border-2 border-gray-700 bg-gray-800 text-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-900/50 transition-all"
                    disabled={isWithdrawing}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{selectedToken}</div>
                </div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="text-gray-400">
                    可提余额:{' '}
                    {currentTokenBalance != null ? parseFloat(formatUnits(currentTokenBalance, currentTokenDecimals)).toFixed(4) : '--'}{' '}
                    {selectedToken}
                  </span>
                </div>
                {currentTokenBalance != null && currentTokenBalance > 0n && (
                  <button
                    onClick={() => setAmount(formatUnits(currentTokenBalance, currentTokenDecimals))}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium mt-1"
                  >
                    全部提现
                  </button>
                )}
              </div>

              {/* 提现按钮 */}
              <button
                onClick={handleWithdraw}
                disabled={isWithdrawing || !amount || !scaAddress || (currentTokenBalance ?? 0n) === 0n}
                className="w-48 pt-30 bg-gradient-to-r from-indigo-600 to-blue-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-indigo-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
              >
                {isWithdrawing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    提现中...
                  </span>
                ) : (
                  `提现 ${selectedToken}`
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
                <p className="text-green-800 font-semibold text-lg">提现成功！</p>
                <p className="text-sm text-green-700 mt-2 break-all font-mono">{txHash}</p>
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium mt-3"
                >
                  在 Etherscan 上查看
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
                <p className="text-red-800 font-semibold text-lg">提现失败</p>
                <p className="text-sm text-red-700 mt-2">{error}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 使用说明 */}
      <div className="bg-gradient-to-br from-indigo-900/30 to-blue-900/30 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">💡</span>
          <h3 className="font-semibold text-gray-100">提现说明</h3>
        </div>
        <ul className="text-sm text-gray-400 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 mt-0.5">•</span>
            <span>从 Aave 提现资产会收回您的存款（aToken 自动销毁）</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 mt-0.5">•</span>
            <span>提现金额包含您赚取的所有利息</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 mt-0.5">•</span>
            <span>提现后资产将转入您的智能账户</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 mt-0.5">•</span>
            <span>如果有未还清的债务，请确保提现后健康因子仍然安全（≥ 1.0）</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-400 mt-0.5">•</span>
            <span>可以选择部分提现或全部提现</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
