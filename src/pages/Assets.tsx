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
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      balance: usdc,
      decimals: 6,
      bgGradient: 'from-blue-400 to-blue-600',
      textColor: 'text-blue-700',
    },
    {
      symbol: 'DAI',
      name: 'Dai Stablecoin',
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10h6M9 14h6" />
        </svg>
      ),
      balance: dai,
      decimals: 18,
      bgGradient: 'from-yellow-400 to-yellow-600',
      textColor: 'text-yellow-700',
    },
    {
      symbol: 'LINK',
      name: 'Chainlink',
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          />
        </svg>
      ),
      balance: linkBalance,
      decimals: 18,
      bgGradient: 'from-indigo-400 to-indigo-600',
      textColor: 'text-indigo-700',
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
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
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          />
        </svg>
      ),
      balance: aLinkBalance,
      decimals: 18,
      price: 15,
      bgGradient: 'from-indigo-400 to-indigo-600',
    },
    {
      symbol: 'WETH',
      aSymbol: 'aWETH',
      name: 'Supplied WETH',
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
          />
        </svg>
      ),
      balance: aWethBalance,
      decimals: 18,
      price: 2000,
      bgGradient: 'from-purple-400 to-purple-600',
    },
    {
      symbol: 'DAI',
      aSymbol: 'aDAI',
      name: 'Supplied DAI',
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10h6M9 14h6" />
        </svg>
      ),
      balance: aDaiBalance,
      decimals: 18,
      price: 1,
      bgGradient: 'from-yellow-400 to-yellow-600',
    },
    {
      symbol: 'USDC',
      aSymbol: 'aUSDC',
      name: 'Supplied USDC',
      emoji: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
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
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-16 w-16 text-gray-600 mx-auto mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
          <h2 className="text-2xl font-bold text-gray-100 mb-2">未连接钱包</h2>
          <p className="text-gray-400">请先连接钱包以查看您的资产</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-100">我的资产</h1>
          <p className="text-gray-400 mt-1">查看钱包余额和 Aave 协议头寸</p>
        </div>
        <RefreshButton onRefresh={handleRefresh} size="md" />
      </div>

      {/* EOA 和 AA 账户卡片 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* EOA 账户卡片 */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-lg p-6 border border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-white">EOA 地址</h2>
              <code className="text-xs text-gray-400 font-mono">
                {eoaAddress?.slice(0, 6)}...{eoaAddress?.slice(-4)}
              </code>
            </div>
            <span className="px-3 py-1 bg-purple-600 text-white text-xs rounded-lg font-semibold">EOA</span>
          </div>
          <div className="text-center py-4 bg-gray-900/50 rounded-lg border border-gray-700">
            <p className="text-gray-400 text-sm mb-1">钱包总价值（估算）</p>
            <p className="text-3xl font-bold text-white">${calculateWalletValue()}</p>
          </div>
        </div>

        {/* AA 账户卡片 */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-lg p-6 border border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-white">AA 地址</h2>
              <code className="text-xs text-gray-400 font-mono">
                {scaAddress?.slice(0, 6)}...{scaAddress?.slice(-4)}
              </code>
            </div>
            <span className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg font-semibold">AA</span>
          </div>
          <div className="text-center py-4 bg-gray-900/50 rounded-lg border border-gray-700">
            <p className="text-gray-400 text-sm mb-1">Aave 存款价值</p>
            <p className="text-3xl font-bold text-white">${calculateAaveValue()}</p>
          </div>
        </div>
      </div>

      {/* 钱包资产列表 */}
      <div>
        <h2 className="text-xl font-bold text-gray-100 mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
            />
          </svg>
          钱包余额
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          {walletAssets.map((asset) => {
            const balance = asset.balance != null ? parseFloat(formatUnits(asset.balance, asset.decimals)) : 0
            const hasBalance = balance > 0

            return (
              <div key={asset.symbol} className="bg-[#1a1f2e] rounded-xl border border-gray-800 p-4 transition-all hover:border-blue-500">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 bg-gradient-to-br ${asset.bgGradient} rounded-full flex items-center justify-center text-white`}
                    >
                      {asset.emoji}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-100">{asset.symbol}</h3>
                      <p className="text-xs text-gray-400">{asset.name}</p>
                    </div>
                  </div>
                  {hasBalance && (
                    <span className="px-3 py-1 bg-green-900/30 text-green-400 text-xs font-semibold rounded-full border border-green-700">
                      持有中
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-sm text-gray-400">余额</span>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-100">{balance.toFixed(asset.decimals === 6 ? 2 : 4)}</p>
                      <p className="text-xs text-gray-400">{asset.symbol}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Aave 协议头寸 */}
      <div className="bg-[#1a1f2e] rounded-xl border border-gray-800 p-6">
        <div className="flex items-center gap-3 mb-6">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-12 w-12 text-purple-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <div>
            <h2 className="text-xl font-bold text-gray-100">Aave 协议头寸</h2>
            <p className="text-sm text-gray-400">您今天存入 Aave 的所有资产（aToken）</p>
          </div>
        </div>

        {/* 总览卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* 总供应 */}
          <div className="bg-gradient-to-br from-green-900/40 to-green-800/30 rounded-xl p-5 border border-green-700/50">
            <div className="flex items-center gap-2 mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-green-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <p className="text-sm text-green-400 font-semibold">总供应价值</p>
            </div>
            <p className="text-3xl font-bold text-green-300 mb-1">${calculateAaveValue()}</p>
            <p className="text-xs text-gray-400">{countAaveAssets()} 种资产</p>
          </div>

          {/* 总借贷 */}
          <div className="bg-gradient-to-br from-orange-900/40 to-orange-800/30 rounded-xl p-5 border border-orange-700/50">
            <div className="flex items-center gap-2 mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-orange-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
              <p className="text-sm text-orange-400 font-semibold">总借贷</p>
            </div>
            <p className="text-3xl font-bold text-orange-300 mb-1">${calculateDebtValue()}</p>
            <p className="text-xs text-gray-400">{countDebtAssets()} 种资产</p>
          </div>

          {/* 健康因子 */}
          <div className="bg-gradient-to-br from-blue-900/40 to-blue-800/30 rounded-xl p-5 border border-blue-700/50">
            <div className="flex items-center gap-2 mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-blue-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-blue-400 font-semibold">健康因子</p>
            </div>
            <p className="text-3xl font-bold text-blue-300 mb-1">
              {userAccountData
                ? userAccountData.totalDebtBase === 0n
                  ? '∞'
                  : Number(formatUnits(userAccountData.healthFactor, 18)).toFixed(2)
                : '—'}
            </p>
            <p className="text-xs text-gray-400">
              {userAccountData
                ? userAccountData.totalDebtBase === 0n
                  ? '无负债'
                  : Number(formatUnits(userAccountData.healthFactor, 18)) >= 1.5
                  ? '健康'
                  : Number(formatUnits(userAccountData.healthFactor, 18)) >= 1.1
                  ? '一般'
                  : '风险'
                : '加载中...'}
            </p>
          </div>
        </div>

        {/* Aave 头寸详情 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 text-green-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            存入明细
          </h3>
          {aavePositions.map((position) => {
            const balance = position.balance != null ? parseFloat(formatUnits(position.balance, position.decimals)) : 0
            const value = balance * position.price

            // if (balance === 0) return null // 只显示有余额的资产

            return (
              <div key={position.symbol} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 bg-gradient-to-br ${position.bgGradient} rounded-full flex items-center justify-center text-white`}
                    >
                      {position.emoji}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-100">
                        {position.symbol} <span className="text-xs text-gray-400">({position.aSymbol})</span>
                      </p>
                      <p className="text-xs text-gray-400">{position.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-100">{balance.toFixed(4)}</p>
                    <p className="text-xs text-gray-400">${value.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            )
          })}

          {countAaveAssets() === 0 && (
            <div className="text-center py-8">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-16 w-16 text-gray-600 mx-auto mb-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
              <p className="text-gray-400">您还没有在 Aave 中存入任何资产</p>
              <p className="text-sm text-gray-500 mt-1">前往「充值」页面开始存款吧！</p>
            </div>
          )}
        </div>
      </div>

      {/* 说明卡片 */}
      <div className="bg-blue-900/20 border border-blue-700/50 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-blue-400 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="text-sm text-blue-300">
              <strong>aToken 说明：</strong>当您将资产存入 Aave 后，您会收到相应的 aToken（如 aLINK、aWETH）。aToken
              会随着时间自动增长，代表您的存款和赚取的利息。
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
