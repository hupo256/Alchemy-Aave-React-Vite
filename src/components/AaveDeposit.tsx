import { useAccount } from 'wagmi'
import { useMemo, useState } from 'react'
import { parseUnits, formatUnits, type Hash } from 'viem'
import { depositWithFallback } from '@/lib/depositWithFallback'
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS } from '@/config/constants'
import { useAaAddress, useUsdcBalance, useDaiBalance, useLinkBalance, useEthBalance } from '@/lib/queries'
import { RefreshButton } from '@/components/RefreshButton'

/**
 * AaveDeposit - 简洁的稳定币充值组件
 *
 * 功能：
 * - 支持选择 USDC、DAI 或 LINK 充值到 Aave
 * - 使用 Paymaster 赞助 Gas
 * - 显示账户余额和充值状态
 */
export function AaveDeposit() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isDepositing, setIsDepositing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusLog, setStatusLog] = useState<string[]>([])
  const [selectedToken, setSelectedToken] = useState<'USDC' | 'DAI' | 'LINK' | 'ETH'>('USDC') // 默认 USDC

  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const { data: aaUsdc, refetch: refetchUsdc } = useUsdcBalance(scaAddress)
  const { data: aaDai, refetch: refetchDai } = useDaiBalance(scaAddress)
  const { data: aaLink, refetch: refetchLink } = useLinkBalance(scaAddress)
  const { data: aaEth, refetch: refetchEth } = useEthBalance(scaAddress)

  // 数据驱动的资产元数据（仅充值支持的资产）
  const assetMeta = useMemo(
    () => [
      {
        id: 'USDC' as const,
        label: 'USDC',
        address: USDC_ADDRESS as `0x${string}`,
        decimals: 6,
        balance: aaUsdc ?? 0n,
        icon: '💵',
        bgColor: 'bg-blue-100',
      },
      {
        id: 'DAI' as const,
        label: 'DAI',
        address: DAI_ADDRESS as `0x${string}`,
        decimals: 18,
        balance: aaDai ?? 0n,
        icon: '💰',
        bgColor: 'bg-yellow-100',
      },
      {
        id: 'LINK' as const,
        label: 'LINK',
        address: LINK_ADDRESS as `0x${string}`,
        decimals: 18,
        balance: aaLink ?? 0n,
        icon: '🔗',
        bgColor: 'bg-blue-200',
      },
      {
        id: 'ETH' as const,
        label: 'ETH',
        address: WETH_ADDRESS as `0x${string}`, // ETH 将被转换为 WETH
        decimals: 18,
        balance: aaEth ?? 0n,
        icon: '⚡',
        bgColor: 'bg-purple-100',
      },
    ],
    [aaUsdc, aaDai, aaLink, aaEth]
  )
  const selectedAsset = useMemo(() => assetMeta.find((a) => a.id === selectedToken)!, [assetMeta, selectedToken])

  // 手动刷新余额
  const toRefreshBalance = async () => {
    await Promise.all([refetchUsdc(), refetchDai(), refetchLink(), refetchEth()])
  }

  // 添加日志
  const addLog = (message: string) => {
    console.log(`[SimpleDeposit] ${message}`)
    setStatusLog((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  // 清空日志
  const clearLogs = () => {
    setStatusLog([])
  }

  // 主充值逻辑（带自动回退）
  async function handleDeposit() {
    if (!eoaAddress || !amount || !scaAddress) return

    setIsDepositing(true)
    setError(null)
    setTxHash(null)
    clearLogs()

    try {
      addLog('开始充值流程...')

      // 检查代币余额
      const amountWei = parseUnits(amount, selectedAsset.decimals)
      const tokenBalance = selectedAsset.balance ?? 0n

      if (tokenBalance < amountWei) {
        throw new Error(
          `${selectedToken} 余额不足：当前 ${formatUnits(
            tokenBalance,
            selectedAsset.decimals
          )} ${selectedToken}，需要 ${amount} ${selectedToken}`
        )
      }

      // 使用带回退功能的充值函数
      const result = await depositWithFallback({
        eoaAddress: eoaAddress as `0x${string}`,
        smartAccountAddress: scaAddress as `0x${string}`,
        tokenAddress: selectedAsset.address,
        tokenSymbol: selectedAsset.id === 'ETH' ? 'WETH' : selectedAsset.id, // ETH 转换为 WETH
        amount,
        decimals: selectedAsset.decimals,
        ethBalance: aaEth ?? 0n,
        onLog: addLog,
        isEthDeposit: selectedAsset.id === 'ETH', // 标记是否为 ETH 充值
      })

      if (result.success && result.txHash) {
        setTxHash(result.txHash)
        setAmount('')

        if (result.usedFallback) {
          addLog(`✅ 已自动切换到 ${result.finalToken}！充值 ${result.finalAmount} ${result.finalToken} 成功`)
          addLog(`交易哈希: ${result.txHash}`)
        } else {
          console.log(`[AA] : ${JSON.stringify(result, null, 2)}`)
          addLog(`✅ 充值成功！交易哈希: ${result.txHash}`)
        }

        // 刷新余额
        toRefreshBalance()
      } else {
        throw new Error(result.error || '充值失败')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)

      // 友好化错误信息
      let friendlyError = errorMessage
      if (errorMessage.includes('Details: 51') || errorMessage.includes('SUPPLY_CAP_EXCEEDED')) {
        friendlyError = `充值失败：${selectedToken} 的 Supply Cap（供给上限）已满。系统已尝试自动切换到 WETH，但失败了。`
      } else if (errorMessage.includes('"message":"51"')) {
        friendlyError = `充值失败：Paymaster 检测到 ${selectedToken} Supply Cap 已满。系统已尝试自动切换到 WETH，但失败了。`
      } else if (errorMessage.includes('execution reverted')) {
        friendlyError = '交易执行失败：可能是余额不足或合约限制。'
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
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 账户信息卡片 */}
      {isConnected && (
        <div className="bg-gradient-to-r from-blue-900/30 to-indigo-900/30 rounded-xl border border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-100">智能账户</h3>
              <p className="text-xs text-gray-400 font-mono mt-1">{scaAddress || '加载中...'}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-green-900/30 text-green-400 border border-green-700 text-xs font-medium rounded-full">
                Sepolia
              </span>
              <RefreshButton onRefresh={toRefreshBalance} size="sm" />
            </div>
          </div>

          {/* 余额卡片网格 */}
          <div className="grid grid-cols-4 gap-4">
            {/* USDC 余额 */}
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-400">USDC</span>
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">💵</span>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-100">{aaUsdc != null ? parseFloat(formatUnits(aaUsdc, 6)).toFixed(2) : '--'}</p>
              <p className="text-xs text-gray-400 mt-1">USD Coin</p>
            </div>

            {/* DAI 余额 */}
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-400">DAI</span>
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">💰</span>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-100">{aaDai != null ? parseFloat(formatUnits(aaDai, 18)).toFixed(2) : '--'}</p>
              <p className="text-xs text-gray-400 mt-1">Dai Stablecoin</p>
            </div>

            {/* LINK 余额 */}
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-400">LINK</span>
                <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
                  <span className="text-lg">🔗</span>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-100">{aaLink != null ? parseFloat(formatUnits(aaLink, 18)).toFixed(4) : '--'}</p>
              <p className="text-xs text-gray-400 mt-1">Chainlink</p>
            </div>

            {/* ETH 余额 */}
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-400">ETH</span>
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">⚡</span>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-100">{aaEth != null ? parseFloat(formatUnits(aaEth, 18)).toFixed(4) : '--'}</p>
              <p className="text-xs text-gray-400 mt-1">Ethereum</p>
            </div>
          </div>
        </div>
      )}

      {/* 充值表单卡片 */}
      <div className="bg-[#1a1f2e] rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-100">充值到 Aave</h2>
            <p className="text-sm text-gray-400 mt-1">使用 Paymaster 免 Gas 费用</p>
          </div>
          {selectedToken && (
            <span className="px-4 py-2 bg-blue-900/30 text-blue-400 border border-blue-700 text-sm font-semibold rounded-lg">
              {selectedToken}
            </span>
          )}
        </div>

        {!isConnected && (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🔐</div>
            <p className="text-gray-400">请先连接钱包</p>
          </div>
        )}

        {isConnected && (
          <div className="space-y-5">
            {/* 代币选择 */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-100">选择充值代币</label>
              <div className="grid grid-cols-4 gap-3">
                {assetMeta.map(({ id: token, balance, decimals, icon, bgColor }) => (
                  <button
                    key={token}
                    onClick={() => setSelectedToken(token)}
                    disabled={isDepositing}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedToken === token
                        ? 'border-blue-500 bg-blue-900/30 scale-105'
                        : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 ${bgColor} rounded-full flex items-center justify-center text-xl`}>{icon}</div>
                      <div className="text-left">
                        <div className={`font-semibold ${selectedToken === token ? 'text-blue-400' : 'text-gray-100'}`}>{token}</div>
                        <div className="text-xs text-gray-400">
                          {balance != null ? parseFloat(formatUnits(balance, decimals)).toFixed(decimals === 6 ? 2 : 4) : '--'}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 充值表单 */}
            <div className="flex items-center justify-between space-y-2 gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-100">充值金额</label>
                <div className="relative">
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 text-lg border-2 border-gray-700 bg-gray-800 text-gray-100 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-900/50 transition-all"
                    disabled={isDepositing}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{selectedToken}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">
                    余额:{' '}
                    {selectedAsset.balance != null
                      ? parseFloat(formatUnits(selectedAsset.balance, selectedAsset.decimals)).toFixed(4)
                      : '--'}{' '}
                    {selectedToken}
                  </span>
                  <button
                    type="button"
                    onClick={() => selectedAsset.balance && setAmount(formatUnits(selectedAsset.balance, selectedAsset.decimals))}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                    disabled={isDepositing || !selectedAsset.balance}
                  >
                    最大
                  </button>
                </div>
              </div>

              {/* 充值按钮 */}
              <button
                onClick={handleDeposit}
                disabled={isDepositing || !amount || !scaAddress}
                className="w-48 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
              >
                {isDepositing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    充值中...
                  </span>
                ) : (
                  `充值 ${selectedToken} 到 Aave`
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
                <p className="text-green-800 font-semibold text-lg">充值成功！</p>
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
                <p className="text-red-800 font-semibold text-lg">充值失败</p>
                <p className="text-sm text-red-700 mt-2">{error}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 使用说明 */}
      <div className="bg-gradient-to-br from-blue-900/30 to-indigo-900/30 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">💡</span>
          <h3 className="font-semibold text-gray-100">使用说明</h3>
        </div>
        <ul className="text-sm text-gray-400 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-0.5">•</span>
            <span>选择要充值的代币：USDC、DAI 或 LINK（推荐 LINK，Supply Cap 更宽松）</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>输入充值金额，可点击"最大"按钮使用全部余额</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>使用 Alchemy Paymaster 赞助 Gas，无需支付手续费</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>如果某个代币 Supply Cap 已满，请切换到其他代币（LINK 通常可用）</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>交易分为两步：授权代币和存入 Aave Protocol</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
