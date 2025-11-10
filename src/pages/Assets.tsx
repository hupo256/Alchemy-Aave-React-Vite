import { useAccount } from 'wagmi'
import { formatUnits } from 'viem'
import {
  useEthBalance,
  useUsdcBalance,
  useDaiBalance,
  useLinkBalance,
  useAaAddress,
  useAaveLinkBalance,
  useAaveDaiBalance,
  useAaveWethBalance,
  useATokenBalance,
  // 添加债务查询hooks
  useVariableDebtEthBalance,
  useVariableDebtLinkBalance,
  useVariableDebtDaiBalance,
  useVariableDebtUsdcBalance,
  useAaveUserAccountData,
} from '@/lib/queries'
import { RefreshButton } from '@/components/RefreshButton'

/**
 * Assets Page - 显示用户的钱包余额和 Aave 协议头寸
 * 包括所有存入 Aave 的资产（LINK、WETH、DAI、USDC）
 */
export default function AssetsPage() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  // 钱包余额
  const { data: ethBalance, refetch: refetchEth } = useEthBalance(scaAddress)
  const { data: usdc, refetch: refetchUsdc } = useUsdcBalance(scaAddress)
  const { data: dai, refetch: refetchDai } = useDaiBalance(scaAddress)
  const { data: linkBalance, refetch: refetchLink } = useLinkBalance(scaAddress)

  // Aave 头寸（aToken 余额 - 代表存入 Aave 的资产）
  const { data: aLinkBalance, refetch: refetchALink } = useAaveLinkBalance(scaAddress)
  const { data: aDaiBalance, refetch: refetchADai } = useAaveDaiBalance(scaAddress)
  const { data: aWethBalance, refetch: refetchAWeth } = useAaveWethBalance(scaAddress)
  const { data: aUsdcBalance, refetch: refetchAUsdc } = useATokenBalance(scaAddress)
  // Aave 债务余额（variable debt tokens）
  const { data: debtEthBalance } = useVariableDebtEthBalance(scaAddress)
  const { data: debtLinkBalance } = useVariableDebtLinkBalance(scaAddress)
  const { data: debtDaiBalance } = useVariableDebtDaiBalance(scaAddress)
  const { data: debtUsdcBalance } = useVariableDebtUsdcBalance(scaAddress)
  // Aave 用户账户数据（含健康因子）
  const { data: userAccountData } = useAaveUserAccountData(scaAddress as `0x${string}` | undefined)

  // 刷新所有余额
  const handleRefresh = () => {
    refetchEth()
    refetchUsdc()
    refetchDai()
    refetchLink()
    refetchALink()
    refetchADai()
    refetchAWeth()
    refetchAUsdc()
    // 注意：债务余额查询会自动更新，不需要手动刷新
  }
  // 计算 Aave 债务总价值
  const calculateDebtValue = () => {
    let total = 0
    if (debtEthBalance) total += parseFloat(formatUnits(debtEthBalance, 18)) * 2000 // ETH = $2000
    if (debtLinkBalance) total += parseFloat(formatUnits(debtLinkBalance, 18)) * 15 // LINK = $15
    if (debtDaiBalance) total += parseFloat(formatUnits(debtDaiBalance, 18)) // DAI = $1
    if (debtUsdcBalance) total += parseFloat(formatUnits(debtUsdcBalance, 6)) // USDC = $1
    return total.toFixed(2)
  }

  // 计算 Aave 债务资产数量
  const countDebtAssets = () => {
    let count = 0
    if (debtEthBalance && debtEthBalance > 0n) count++
    if (debtLinkBalance && debtLinkBalance > 0n) count++
    if (debtDaiBalance && debtDaiBalance > 0n) count++
    if (debtUsdcBalance && debtUsdcBalance > 0n) count++
    return count
  }

  // 计算钱包总价值（使用模拟价格）
  const calculateWalletValue = () => {
    let total = 0
    if (ethBalance) total += parseFloat(formatUnits(ethBalance, 18)) * 2000 // ETH = $2000
    if (usdc) total += parseFloat(formatUnits(usdc, 6)) // USDC = $1
    if (dai) total += parseFloat(formatUnits(dai, 18)) // DAI = $1
    if (linkBalance) total += parseFloat(formatUnits(linkBalance, 18)) * 15 // LINK = $15
    return total.toFixed(2)
  }

  // 计算 Aave 头寸总价值
  const calculateAaveValue = () => {
    let total = 0
    if (aLinkBalance) total += parseFloat(formatUnits(aLinkBalance, 18)) * 15 // LINK = $15
    if (aWethBalance) total += parseFloat(formatUnits(aWethBalance, 18)) * 2000 // WETH = $2000
    if (aDaiBalance) total += parseFloat(formatUnits(aDaiBalance, 18)) // DAI = $1
    if (aUsdcBalance) total += parseFloat(formatUnits(aUsdcBalance, 6)) // USDC = $1
    return total.toFixed(2)
  }

  // 计算 Aave 资产数量
  const countAaveAssets = () => {
    let count = 0
    if (aLinkBalance && aLinkBalance > 0n) count++
    if (aWethBalance && aWethBalance > 0n) count++
    if (aDaiBalance && aDaiBalance > 0n) count++
    if (aUsdcBalance && aUsdcBalance > 0n) count++
    return count
  }

  // 钱包资产配置
  const walletAssets = [
    {
      symbol: 'USDC',
      name: 'USD Coin',
      emoji: '💵',
      balance: usdc,
      decimals: 6,
      bgGradient: 'from-blue-400 to-blue-600',
      textColor: 'text-blue-700',
    },
    {
      symbol: 'DAI',
      name: 'Dai Stablecoin',
      emoji: '🟡',
      balance: dai,
      decimals: 18,
      bgGradient: 'from-yellow-400 to-yellow-600',
      textColor: 'text-yellow-700',
    },
    {
      symbol: 'LINK',
      name: 'Chainlink',
      emoji: '🔗',
      balance: linkBalance,
      decimals: 18,
      bgGradient: 'from-indigo-400 to-indigo-600',
      textColor: 'text-indigo-700',
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      emoji: '⟠',
      balance: ethBalance,
      decimals: 18,
      bgGradient: 'from-purple-400 to-purple-600',
      textColor: 'text-purple-700',
    },
  ]

  // Aave 头寸配置（所有可能的资产）
  const aavePositions = [
    {
      symbol: 'LINK',
      aSymbol: 'aLINK',
      name: 'Supplied LINK',
      emoji: '🔗',
      balance: aLinkBalance,
      decimals: 18,
      price: 15,
      bgGradient: 'from-indigo-400 to-indigo-600',
    },
    {
      symbol: 'WETH',
      aSymbol: 'aWETH',
      name: 'Supplied WETH',
      emoji: '💎',
      balance: aWethBalance,
      decimals: 18,
      price: 2000,
      bgGradient: 'from-purple-400 to-purple-600',
    },
    {
      symbol: 'DAI',
      aSymbol: 'aDAI',
      name: 'Supplied DAI',
      emoji: '🟡',
      balance: aDaiBalance,
      decimals: 18,
      price: 1,
      bgGradient: 'from-yellow-400 to-yellow-600',
    },
    {
      symbol: 'USDC',
      aSymbol: 'aUSDC',
      name: 'Supplied USDC',
      emoji: '💵',
      balance: aUsdcBalance,
      decimals: 6,
      price: 1,
      bgGradient: 'from-blue-400 to-blue-600',
    },
  ]

  if (!isConnected) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center">
          <div className="text-6xl mb-4">🔐</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">未连接钱包</h2>
          <p className="text-gray-600">请先连接钱包以查看您的资产</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">我的资产</h1>
          <p className="text-gray-500 mt-1">查看钱包余额和 Aave 协议头寸</p>
        </div>
        <RefreshButton onRefresh={handleRefresh} size="md" />
      </div>

      {/* 账户信息卡片 */}
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm mb-1">智能账户地址</p>
            <p className="font-mono text-sm">{scaAddress || '加载中...'}</p>
          </div>
          <div className="text-right">
            <p className="text-blue-100 text-sm mb-1">钱包总价值（估算）</p>
            <p className="text-3xl font-bold">${calculateWalletValue()}</p>
          </div>
        </div>
      </div>

      {/* 钱包资产列表 */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">💼 钱包余额</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          {walletAssets.map((asset) => {
            const balance = asset.balance != null ? parseFloat(formatUnits(asset.balance, asset.decimals)) : 0
            const hasBalance = balance > 0

            return (
              <div
                key={asset.symbol}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 transition-transform hover:scale-105"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 bg-gradient-to-br ${asset.bgGradient} rounded-full flex items-center justify-center text-2xl`}
                    >
                      {asset.emoji}
                    </div>
                    <div>
                      <h3 className={`text-lg font-bold ${asset.textColor}`}>{asset.symbol}</h3>
                      <p className="text-xs text-gray-500">{asset.name}</p>
                    </div>
                  </div>
                  {hasBalance && <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">持有中</span>}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-sm text-gray-600">余额</span>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-800">{balance.toFixed(asset.decimals === 6 ? 2 : 4)}</p>
                      <p className="text-xs text-gray-500">{asset.symbol}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Aave 协议头寸 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-2xl">
            📊
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">Aave 协议头寸</h2>
            <p className="text-sm text-gray-500">您今天存入 Aave 的所有资产（aToken）</p>
          </div>
        </div>

        {/* 总览卡片 */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* 总供应 */}
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-green-600 font-medium mb-1">总供应价值</p>
            <p className="text-2xl font-bold text-green-700">${calculateAaveValue()}</p>
            <p className="text-xs text-gray-500 mt-1">{countAaveAssets()} 种资产</p>
          </div>

          {/* 总借贷 */}
          <div className="bg-orange-50 rounded-lg p-4">
            <p className="text-xs text-orange-600 font-medium mb-1">总借贷</p>
            <p className="text-2xl font-bold text-orange-700">${calculateDebtValue()}</p>
            <p className="text-xs text-gray-500 mt-1">{countDebtAssets()} 资产</p>
          </div>

          {/* 健康因子 */}
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-xs text-blue-600 font-medium mb-1">健康因子</p>
            <p className="text-2xl font-bold text-blue-700">
              {userAccountData
                ? userAccountData.totalDebtBase === 0n
                  ? '∞'
                  : Number(formatUnits(userAccountData.healthFactor, 18)).toFixed(2)
                : '加载中...'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {userAccountData
                ? userAccountData.totalDebtBase === 0n
                  ? '无负债'
                  : Number(formatUnits(userAccountData.healthFactor, 18)) >= 1
                  ? '安全'
                  : '风险'
                : '——'}
            </p>
          </div>
        </div>

        {/* Aave 头寸详情 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">📈 存入明细</h3>
          {aavePositions.map((position) => {
            const balance = position.balance != null ? parseFloat(formatUnits(position.balance, position.decimals)) : 0
            const value = balance * position.price

            // if (balance === 0) return null // 只显示有余额的资产

            return (
              <div key={position.symbol} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 bg-gradient-to-br ${position.bgGradient} rounded-full flex items-center justify-center text-xl`}
                    >
                      {position.emoji}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">
                        {position.symbol} <span className="text-xs text-gray-500">({position.aSymbol})</span>
                      </p>
                      <p className="text-xs text-gray-500">{position.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-800">{balance.toFixed(4)}</p>
                    <p className="text-xs text-gray-500">${value.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            )
          })}

          {countAaveAssets() === 0 && (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">💡</div>
              <p className="text-gray-500">您还没有在 Aave 中存入任何资产</p>
              <p className="text-sm text-gray-400 mt-1">前往「充值」页面开始存款吧！</p>
            </div>
          )}
        </div>
      </div>

      {/* 说明卡片 */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <span className="text-xl">ℹ️</span>
          <div>
            <p className="text-sm text-blue-800">
              <strong>aToken 说明：</strong>当您将资产存入 Aave 后，您会收到相应的 aToken（如 aLINK、aWETH）。aToken
              会随着时间自动增长，代表您的存款和赚取的利息。
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
