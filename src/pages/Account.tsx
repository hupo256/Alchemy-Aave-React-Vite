import { useAccount } from 'wagmi'
import { WalletConnect } from '@/components/WalletConnect'
import { UI } from '@/common/uiText'
import { etherscanAddress } from '@/common/urls'
import {
  useAaAddress,
  useUsdcBalance,
  useEthBalance,
  useDaiBalance,
  useLinkBalance,
  useAaveWethBalance,
  useAaveDaiBalance,
  useAaveLinkBalance,
  useATokenBalance,
  useAaveUserAccountData,
} from '@/lib/queries'
import { formatUnits } from 'viem'
import type { UserAccountDataLike } from '@/components/HealthBadge'
import { HealthBadge } from '@/components/HealthBadge'
import { getBalance } from '@/lib/balance'
import { useState, useEffect } from 'react'
import { WETH_ADDRESS } from '@/config/constants'

export function Account() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  // EOA 余额
  const { data: eoaEthBalance, refetch: refetchEoaEth } = useEthBalance(eoaAddress as `0x${string}` | undefined)
  const { data: eoaDaiBalance, refetch: refetchEoaDai } = useDaiBalance(eoaAddress as `0x${string}` | undefined)
  const { data: eoaUsdcBalance, refetch: refetchEoaUsdc } = useUsdcBalance(eoaAddress as `0x${string}` | undefined)
  const { data: eoaLinkBalance, refetch: refetchEoaLink } = useLinkBalance(eoaAddress as `0x${string}` | undefined)
  const [eoaWethBalance, setEoaWethBalance] = useState<bigint | null>(null)

  // AA 余额
  const { data: aaEthBalance, refetch: refetchAaEth } = useEthBalance(scaAddress)
  const { data: aaDaiBalance, refetch: refetchAaDai } = useDaiBalance(scaAddress)
  const { data: aaUsdcBalance, refetch: refetchAaUsdc } = useUsdcBalance(scaAddress)
  const { data: aaLinkBalance, refetch: refetchAaLink } = useLinkBalance(scaAddress)
  const [aaWethBalance, setAaWethBalance] = useState<bigint | null>(null)

  // Aave aToken 余额
  const { data: aWethBalance, refetch: refetchAWeth } = useAaveWethBalance(scaAddress)
  const { data: aDaiBalance, refetch: refetchADai } = useAaveDaiBalance(scaAddress)
  const { data: aUsdcBalance, refetch: refetchAUsdc } = useATokenBalance(scaAddress)
  const { data: aLinkBalance, refetch: refetchALink } = useAaveLinkBalance(scaAddress)

  // Aave 用户账户数据
  const { data: userAccountData, refetch: refetchUserAccountData } = useAaveUserAccountData(scaAddress)

  // 加载 WETH 余额
  useEffect(() => {
    if (eoaAddress) {
      getBalance(eoaAddress as `0x${string}`, WETH_ADDRESS as `0x${string}`)
        .then(setEoaWethBalance)
        .catch(() => setEoaWethBalance(null))
    }
  }, [eoaAddress])

  useEffect(() => {
    if (scaAddress) {
      getBalance(scaAddress as `0x${string}`, WETH_ADDRESS as `0x${string}`)
        .then(setAaWethBalance)
        .catch(() => setAaWethBalance(null))
    }
  }, [scaAddress])

  const formatBalance = (balance: bigint | null | undefined, decimals: number = 18) => {
    if (balance == null) return '0.000000'
    return parseFloat(formatUnits(balance, decimals)).toFixed(6)
  }

  // 健康因子计算
  const healthFactor = userAccountData?.healthFactor ? parseFloat(formatUnits(userAccountData.healthFactor, 18)) : null

  // 为 HealthBadge 转换类型（currentLiquidationThreshold 需要 number）
  const userAccountDataForBadge: UserAccountDataLike | null = userAccountData
    ? {
        ...userAccountData,
        currentLiquidationThreshold: userAccountData.currentLiquidationThreshold
          ? Number(userAccountData.currentLiquidationThreshold)
          : null,
      }
    : null

  // 手动刷新所有余额
  const handleRefreshAll = async () => {
    await Promise.all([
      // EOA 余额
      refetchEoaEth(),
      refetchEoaDai(),
      refetchEoaUsdc(),
      refetchEoaLink(),
      // AA 余额
      refetchAaEth(),
      refetchAaDai(),
      refetchAaUsdc(),
      refetchAaLink(),
      // Aave aToken 余额
      refetchAWeth(),
      refetchADai(),
      refetchAUsdc(),
      refetchALink(),
      // 用户账户数据
      refetchUserAccountData(),
    ])

    // 重新加载 WETH 余额
    if (eoaAddress) {
      const wethBalance = await getBalance(eoaAddress as `0x${string}`, WETH_ADDRESS as `0x${string}`)
      setEoaWethBalance(wethBalance)
    }
    if (scaAddress) {
      const wethBalance = await getBalance(scaAddress as `0x${string}`, WETH_ADDRESS as `0x${string}`)
      setAaWethBalance(wethBalance)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">账户概览</h1>
        <button
          onClick={handleRefreshAll}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          刷新数据
        </button>
      </div>

      {/* 钱包连接 */}
      {!isConnected && (
        <div className="bg-yellow-900/30 border border-yellow-700/50 rounded-lg p-6 text-center">
          <p className="text-yellow-200 mb-4">请先连接钱包以查看账户信息</p>
          <WalletConnect />
        </div>
      )}

      {isConnected && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* EOA 账户卡片 */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-lg p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-7 w-7 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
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
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm text-gray-300 font-mono">
                    {eoaAddress?.slice(0, 6)}...{eoaAddress?.slice(-4)}
                  </code>
                  <button
                    onClick={() => navigator.clipboard.writeText(eoaAddress || '')}
                    className="px-2 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded transition-colors"
                  >
                    复制
                  </button>
                  <a
                    href={etherscanAddress(eoaAddress || '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded transition-colors"
                  >
                    {UI.BLOCK_EXPLORER}
                  </a>
                  <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded">EOA</span>
                </div>
              </div>
            </div>

            {/* EOA 余额网格 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">ETH</div>
                <div className="text-xl font-bold text-white">{formatBalance(eoaEthBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">WETH</div>
                <div className="text-xl font-bold text-white">{formatBalance(eoaWethBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">DAI</div>
                <div className="text-xl font-bold text-white">{formatBalance(eoaDaiBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">USDC</div>
                <div className="text-xl font-bold text-white">{formatBalance(eoaUsdcBalance, 6)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">LINK</div>
                <div className="text-xl font-bold text-white">{formatBalance(eoaLinkBalance, 18)}</div>
              </div>
            </div>
          </div>

          {/* AA 账户卡片 */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-lg p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-7 w-7 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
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
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm text-gray-300 font-mono">
                    {scaAddress?.slice(0, 6)}...{scaAddress?.slice(-4)}
                  </code>
                  <button
                    onClick={() => navigator.clipboard.writeText(scaAddress || '')}
                    className="px-2 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded transition-colors"
                  >
                    复制
                  </button>
                  <a
                    href={etherscanAddress(scaAddress || '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded transition-colors"
                  >
                    {UI.BLOCK_EXPLORER}
                  </a>
                  <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded">AA</span>
                </div>
              </div>
            </div>

            {/* AA 余额网格 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">ETH</div>
                <div className="text-xl font-bold text-white">{formatBalance(aaEthBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">WETH</div>
                <div className="text-xl font-bold text-white">{formatBalance(aaWethBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">DAI</div>
                <div className="text-xl font-bold text-white">{formatBalance(aaDaiBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">USDC</div>
                <div className="text-xl font-bold text-white">{formatBalance(aaUsdcBalance, 6)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">LINK</div>
                <div className="text-xl font-bold text-white">{formatBalance(aaLinkBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">aWETH</div>
                <div className="text-xl font-bold text-white">{formatBalance(aWethBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">aDAI</div>
                <div className="text-xl font-bold text-white">{formatBalance(aDaiBalance, 18)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">aUSDC</div>
                <div className="text-xl font-bold text-white">{formatBalance(aUsdcBalance, 6)}</div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">aLINK</div>
                <div className="text-xl font-bold text-white">{formatBalance(aLinkBalance, 18)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aave 健康因子详情 */}
      {isConnected && userAccountData && <HealthBadge hf={healthFactor} userAccountData={userAccountDataForBadge} />}
    </div>
  )
}
