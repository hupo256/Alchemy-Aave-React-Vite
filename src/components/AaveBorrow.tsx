import { useAccount } from 'wagmi'
import { useState, useEffect } from 'react'
import { parseUnits, formatUnits, type Hash } from 'viem'
import { createAASmartAccount, sendUserOperation, waitForUserOperation } from '@/lib/aa'
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS, AAVE_V3_POOL_ADDRESS } from '@/config/constants'
import { useAaAddress, useUsdcBalance, useDaiBalance, useLinkBalance, useEthBalance, useAaveUserAccountData } from '@/lib/queries'
import { AAVE_POOL_ABI } from '@/contracts/abis'
import { encodeFunctionData } from 'viem'
import { getBalance } from '@/lib/balance'

/**
 * AaveBorrow - Aave 借贷组件
 *
 * 功能：
 * - 支持借贷 USDC、DAI、LINK
 * - 使用 Paymaster 赞助 Gas
 * - 显示可借贷额度和当前借贷状态
 */
export function AaveBorrow() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isBorrowing, setIsBorrowing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusLog, setStatusLog] = useState<string[]>([])
  const [selectedToken, setSelectedToken] = useState<'USDC' | 'DAI' | 'LINK' | 'WETH'>('USDC')
  const [aaWeth, setAaWeth] = useState<bigint | null>(null)

  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const { data: aaUsdc, refetch: refetchUsdc } = useUsdcBalance(scaAddress)
  const { data: aaDai, refetch: refetchDai } = useDaiBalance(scaAddress)
  const { data: aaLink, refetch: refetchLink } = useLinkBalance(scaAddress)
  const { data: aaEth, refetch: refetchEth } = useEthBalance(scaAddress)
  const { data: userAccountData } = useAaveUserAccountData(scaAddress)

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
  const currentTokenDecimals = selectedToken === 'USDC' ? 6 : 18

  // 计算可借额度（基于 availableBorrowsBase，以 USD 为单位，8位小数）
  const availableBorrowInUsd = userAccountData?.availableBorrowsBase ? parseFloat(formatUnits(userAccountData.availableBorrowsBase, 8)) : 0

  // 计算健康因子（1e18 精度）
  const healthFactor = userAccountData?.healthFactor ? parseFloat(formatUnits(userAccountData.healthFactor, 18)) : null

  // 健康因子状态判断
  const getHealthFactorStatus = (hf: number | null) => {
    if (hf === null || hf === Infinity) return { color: 'text-gray-500', bgColor: 'bg-gray-100', label: '无债务', icon: '⚪' }
    if (hf < 1.1) return { color: 'text-red-600', bgColor: 'bg-red-100', label: '危险', icon: '🔴' }
    if (hf < 1.5) return { color: 'text-orange-600', bgColor: 'bg-orange-100', label: '警告', icon: '🟠' }
    if (hf < 2) return { color: 'text-yellow-600', bgColor: 'bg-yellow-100', label: '一般', icon: '🟡' }
    return { color: 'text-green-600', bgColor: 'bg-green-100', label: '健康', icon: '🟢' }
  }

  const healthFactorStatus = getHealthFactorStatus(healthFactor)

  // 手动刷新余额
  const toRefreshBalance = async () => {
    await Promise.all([refetchUsdc(), refetchDai(), refetchLink(), refetchEth()])
  }

  // 添加日志
  const addLog = (message: string) => {
    console.log(`[AaveBorrow] ${message}`)
    setStatusLog((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  // 清空日志
  const clearLogs = () => {
    setStatusLog([])
  }

  // 主借贷逻辑
  async function handleBorrow() {
    if (!eoaAddress || !amount || !scaAddress) return

    setIsBorrowing(true)
    setError(null)
    setTxHash(null)
    clearLogs()

    try {
      addLog('开始借贷流程...')

      // Step 1: 创建智能账户 (使用 Paymaster)
      addLog('创建智能账户...')
      const smartAccount = await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address

      if (!smartAccountAddress) {
        throw new Error('无法获取智能账户地址')
      }

      addLog(`智能账户地址: ${smartAccountAddress}`)

      // Step 2: 准备借贷参数
      const amountWei = parseUnits(amount, currentTokenDecimals)
      addLog(`准备借贷 ${amount} ${selectedToken}`)

      // Step 3: 创建 Aave 借贷交易
      // borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf)
      // interestRateMode: 2 = Variable (可变利率)
      const borrowData = encodeFunctionData({
        abi: AAVE_POOL_ABI,
        functionName: 'borrow',
        args: [currentTokenAddress as `0x${string}`, amountWei, 2, 0, smartAccountAddress as `0x${string}`],
      })

      // Step 4: 执行借贷
      addLog('从 Aave 借贷...')
      const borrowHash = await sendUserOperation(smartAccount, [
        {
          to: AAVE_V3_POOL_ADDRESS as `0x${string}`,
          data: borrowData,
        },
      ])

      const finalTxHash = await waitForUserOperation(smartAccount, borrowHash)

      setTxHash(finalTxHash)
      setAmount('')
      addLog(`借贷成功！交易哈希: ${finalTxHash}`)

      // 刷新余额
      toRefreshBalance()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)

      // 友好化错误信息
      let friendlyError = errorMessage
      if (errorMessage.includes('collateral')) {
        friendlyError = '借贷失败：抵押品不足。请先存入资产作为抵押。'
      } else if (errorMessage.includes('borrow cap')) {
        friendlyError = '借贷失败：该资产的借贷上限已满，请尝试其他资产。'
      } else if (errorMessage.includes('User rejected')) {
        friendlyError = '用户取消了交易'
      } else if (errorMessage.includes('execution reverted')) {
        friendlyError = '交易执行失败：可能是借贷额度不足或健康因子过低。'
      }

      setError(friendlyError)
      addLog(`❌ 错误: ${friendlyError}`)
    } finally {
      setIsBorrowing(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 借贷表单卡片 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">从 Aave 借贷</h2>
            <p className="text-sm text-gray-500 mt-1">使用 Paymaster 免 Gas 费用</p>
          </div>
          {selectedToken && (
            <span className="px-4 py-2 bg-orange-50 text-orange-700 text-sm font-semibold rounded-lg">{selectedToken}</span>
          )}
        </div>

        {!isConnected && (
          <div className="text-center py-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">请先连接钱包</h3>
          </div>
        )}

        {isConnected && (
          <div className="space-y-5">
            {/* 健康因子显示 */}
            {userAccountData && (
              <div
                className={`${healthFactorStatus.bgColor} border-2 ${healthFactorStatus.color.replace('text-', 'border-')} rounded-xl p-4`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{healthFactorStatus.icon}</span>
                    <div>
                      <div className="text-sm font-semibold text-gray-700">健康因子</div>
                      <div className={`text-2xl font-bold ${healthFactorStatus.color}`}>
                        {healthFactor === null || healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${healthFactorStatus.bgColor} ${healthFactorStatus.color}`}
                    >
                      {healthFactorStatus.label}
                    </div>
                    <div className="text-xs text-gray-600 mt-2">
                      {healthFactor && healthFactor < 2 && healthFactor !== Infinity ? '建议增加抵押品或偿还部分债务' : '状态良好'}
                    </div>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-300 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-gray-600">总抵押品</div>
                    <div className="font-semibold text-gray-800">
                      $
                      {userAccountData.totalCollateralBase
                        ? parseFloat(formatUnits(userAccountData.totalCollateralBase, 8)).toFixed(2)
                        : '0.00'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600">总债务</div>
                    <div className="font-semibold text-gray-800">
                      ${userAccountData.totalDebtBase ? parseFloat(formatUnits(userAccountData.totalDebtBase, 8)).toFixed(2) : '0.00'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600">可借额度</div>
                    <div className="font-semibold text-gray-800">${availableBorrowInUsd.toFixed(2)}</div>
                  </div>
                </div>
              </div>
            )}

            {/* 代币选择 */}
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-700">选择借贷资产</label>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { token: 'USDC' as const, balance: aaUsdc, decimals: 6, bgColor: 'bg-blue-100' },
                  { token: 'DAI' as const, balance: aaDai, decimals: 18, bgColor: 'bg-yellow-100' },
                  { token: 'LINK' as const, balance: aaLink, decimals: 18, bgColor: 'bg-blue-200' },
                  { token: 'WETH' as const, balance: aaWeth, decimals: 18, bgColor: 'bg-purple-100' },
                ].map(({ token, balance, decimals, bgColor }) => (
                  <button
                    key={token}
                    onClick={() => setSelectedToken(token)}
                    disabled={isBorrowing}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedToken === token
                        ? 'border-orange-500 bg-orange-50 shadow-md scale-105'
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 ${bgColor} rounded-full flex items-center justify-center font-semibold text-sm`}>
                        {token}
                      </div>
                      <div className="text-left">
                        <div className={`font-semibold ${selectedToken === token ? 'text-orange-700' : 'text-gray-800'}`}>{token}</div>
                        <div className="text-xs text-gray-500">
                          余额: {balance != null ? parseFloat(formatUnits(balance, decimals)).toFixed(decimals === 6 ? 2 : 4) : '--'}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 借贷金额输入 */}
            <div className="flex items-center justify-between space-y-2 gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-700">借贷金额</label>
                <div className="relative">
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all"
                    disabled={isBorrowing}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{selectedToken}</div>
                </div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="text-gray-500">
                    钱包余额:{' '}
                    {currentTokenBalance != null ? parseFloat(formatUnits(currentTokenBalance, currentTokenDecimals)).toFixed(4) : '--'}{' '}
                    {selectedToken}
                  </span>
                  <span className="text-orange-600 font-medium">
                    {availableBorrowInUsd > 0 ? `可借额度: ≈ $${availableBorrowInUsd.toFixed(2)} USD` : '可借额度: 需要先存入抵押品'}
                  </span>
                </div>
              </div>

              {/* 借贷按钮 */}
              <button
                onClick={handleBorrow}
                disabled={isBorrowing || !amount || !scaAddress}
                className="w-48 bg-gradient-to-r from-orange-600 to-red-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-orange-700 hover:to-red-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
              >
                {isBorrowing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    借贷中...
                  </span>
                ) : (
                  `从 Aave 借贷 ${selectedToken}`
                )}
              </button>
            </div>
          </div>
        )}

        {/* 状态日志 */}
        {statusLog.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-4 space-y-1 max-h-60 overflow-y-auto border border-gray-200 mt-4">
            <div className="font-semibold text-sm mb-2 text-gray-700">执行日志</div>
            {statusLog.map((log, idx) => (
              <div key={idx} className="text-xs text-gray-600 font-mono">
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
                <p className="text-green-800 font-semibold text-lg">借贷成功！</p>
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
                <p className="text-red-800 font-semibold text-lg">借贷失败</p>
                <p className="text-sm text-red-700 mt-2">{error}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 使用说明 */}
      <div className="bg-gradient-to-br from-orange-50 to-red-50 border border-orange-100 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">⚠️</span>
          <h3 className="font-semibold text-orange-900">借贷说明</h3>
        </div>
        <ul className="text-sm text-orange-800 space-y-2">
          <li className="flex items-start gap-2">
            <span className="text-orange-500 mt-0.5">•</span>
            <span>借贷前需要先存入资产作为抵押品（在上方「充值到 Aave」区域操作）</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-orange-500 mt-0.5">•</span>
            <span>可借金额取决于您的抵押品价值和健康因子</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-orange-500 mt-0.5">•</span>
            <span>借贷资产会直接转入您的智能账户钱包</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-orange-500 mt-0.5">•</span>
            <span>借贷采用可变利率，利息会随时间累积</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-orange-500 mt-0.5">•</span>
            <span>请注意维持健康因子 &gt; 1，否则可能被清算</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
