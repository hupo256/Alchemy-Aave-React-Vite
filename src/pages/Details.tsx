import { AaveReservesList } from '@/components/AaveReservesList'
import { SponsorHealthCheck } from '@/components/SponsorHealthCheck'
import { useState } from 'react'
import { fetchReservesWithCaps, discoverDataProviderFromPool, type ReserveCapInfo } from '@/lib/aave'
import { useAccount } from 'wagmi'
import { useAaAddress } from '@/lib/queries'

export function Details() {
  const [activeTab, setActiveTab] = useState<'reserves' | 'sponsor'>('reserves')

  // Reserves 相关状态
  const [reserves, setReserves] = useState<ReserveCapInfo[] | null>(null)
  const [loadingReserves, setLoadingReserves] = useState(false)
  const [dataProviderAddr, setDataProviderAddr] = useState<string>('')
  const [discoveringProvider, setDiscoveringProvider] = useState(false)

  // Sponsor Health Check 相关状态
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const [hcMsg, setHcMsg] = useState<string | null>(null)
  const [hcRunning, setHcRunning] = useState(false)
  const [forceUnsponsored, setForceUnsponsored] = useState(false)

  // 自动发现 Data Provider
  const autoDiscoverProvider = async () => {
    setDiscoveringProvider(true)
    try {
      const addr = await discoverDataProviderFromPool()
      setDataProviderAddr(addr)
    } catch (err) {
      console.error('Failed to discover data provider:', err)
    } finally {
      setDiscoveringProvider(false)
    }
  }

  // 刷新 Reserves
  const refreshReserves = async () => {
    setLoadingReserves(true)
    try {
      const data = await fetchReservesWithCaps(dataProviderAddr as `0x${string}`)
      setReserves(data)
    } catch (err) {
      console.error('Failed to fetch reserves:', err)
    } finally {
      setLoadingReserves(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">资产详情</h1>
        <p className="text-gray-600">查看 Aave 市场数据和系统状态</p>
      </div>

      {/* 标签切换 */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => setActiveTab('reserves')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'reserves' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            📊 Reserves 列表
          </button>
          <button
            onClick={() => setActiveTab('sponsor')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'sponsor' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            ⛽ Gas 赞助状态
          </button>
        </div>
      </div>

      {/* 内容区域 */}
      {activeTab === 'reserves' && (
        <>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">📊 Aave Reserves 信息</h3>
            <p className="text-sm text-blue-800">
              以下是 Aave V3 Sepolia 市场上所有可用的资产列表，包括 Supply Cap、Total Supply 和利率信息。
            </p>
          </div>
          <AaveReservesList
            reserves={reserves}
            loadingReserves={loadingReserves}
            dataProviderAddr={dataProviderAddr}
            setDataProviderAddr={setDataProviderAddr}
            discoveringProvider={discoveringProvider}
            autoDiscoverProvider={autoDiscoverProvider}
            refreshReserves={refreshReserves}
          />
        </>
      )}

      {activeTab === 'sponsor' && (
        <>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">⛽ Gas Manager 状态</h3>
            <p className="text-sm text-blue-800">检查 Paymaster 和 Gas Manager Policy 的健康状态，确保 Gas 赞助功能正常工作。</p>
          </div>
          <SponsorHealthCheck
            scaAddress={scaAddress}
            hcMsg={hcMsg}
            hcRunning={hcRunning}
            setHcMsg={setHcMsg}
            setHcRunning={setHcRunning}
            forceUnsponsored={forceUnsponsored}
            setForceUnsponsored={setForceUnsponsored}
          />
        </>
      )}

      {/* 统计信息 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="text-sm text-gray-600 mb-2">总锁仓价值（TVL）</div>
          <div className="text-2xl font-bold text-gray-800">$128.5M</div>
          <div className="text-sm text-green-600 mt-1">↑ 12.3%</div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="text-sm text-gray-600 mb-2">24h 交易量</div>
          <div className="text-2xl font-bold text-gray-800">$8.2M</div>
          <div className="text-sm text-green-600 mt-1">↑ 5.7%</div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="text-sm text-gray-600 mb-2">活跃用户</div>
          <div className="text-2xl font-bold text-gray-800">12,456</div>
          <div className="text-sm text-blue-600 mt-1">在线中</div>
        </div>
      </div>

      {/* Aave 市场链接 */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">相关链接</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <a
            href="https://app.aave.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-500 transition-colors"
          >
            <div>
              <div className="font-medium text-gray-800">Aave 官方应用</div>
              <div className="text-sm text-gray-600">访问 Aave 主网应用</div>
            </div>
            <div className="text-2xl">→</div>
          </a>

          <a
            href="https://docs.aave.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-500 transition-colors"
          >
            <div>
              <div className="font-medium text-gray-800">Aave 文档</div>
              <div className="text-sm text-gray-600">查看技术文档</div>
            </div>
            <div className="text-2xl">→</div>
          </a>

          <a
            href="https://sepolia.etherscan.io"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-500 transition-colors"
          >
            <div>
              <div className="font-medium text-gray-800">Sepolia 浏览器</div>
              <div className="text-sm text-gray-600">查看链上数据</div>
            </div>
            <div className="text-2xl">→</div>
          </a>

          <a
            href="https://faucet.sepolia.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-500 transition-colors"
          >
            <div>
              <div className="font-medium text-gray-800">Sepolia 水龙头</div>
              <div className="text-sm text-gray-600">获取测试 ETH</div>
            </div>
            <div className="text-2xl">→</div>
          </a>
        </div>
      </div>
    </div>
  )
}
