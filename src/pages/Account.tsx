import { useAccount } from 'wagmi'
import { WalletConnect } from '@/components/WalletConnect'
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
} from '@/lib/queries'
import { formatUnits } from 'viem'
import { getBalance } from '@/lib/balance'
import { useState, useEffect } from 'react'
import { WETH_ADDRESS } from '@/config/constants'

export function Account() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  // EOA 余额
  const { data: eoaEthBalance } = useEthBalance(eoaAddress as `0x${string}` | undefined)
  const { data: eoaDaiBalance } = useDaiBalance(eoaAddress as `0x${string}` | undefined)
  const { data: eoaUsdcBalance } = useUsdcBalance(eoaAddress as `0x${string}` | undefined)
  const [eoaWethBalance, setEoaWethBalance] = useState<bigint | null>(null)

  // AA 余额
  const { data: aaEthBalance } = useEthBalance(scaAddress)
  const { data: aaDaiBalance } = useDaiBalance(scaAddress)
  const { data: aaUsdcBalance } = useUsdcBalance(scaAddress)
  const [aaWethBalance, setAaWethBalance] = useState<bigint | null>(null)

  // Aave aToken 余额
  const { data: aWethBalance } = useAaveWethBalance(scaAddress)
  const { data: aDaiBalance } = useAaveDaiBalance(scaAddress)
  const { data: aUsdcBalance } = useATokenBalance(scaAddress)
  const { data: aLinkBalance } = useAaveLinkBalance(scaAddress)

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">账户概览</h1>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
        >
          手动刷新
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
              <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center text-2xl">🧱</div>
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
                    href={`https://sepolia.etherscan.io/address/${eoaAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded transition-colors"
                  >
                    区块浏览器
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
            </div>
          </div>

          {/* AA 账户卡片 */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-lg p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center text-2xl">🧙</div>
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
                    href={`https://sepolia.etherscan.io/address/${scaAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded transition-colors"
                  >
                    区块浏览器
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
    </div>
  )
}
