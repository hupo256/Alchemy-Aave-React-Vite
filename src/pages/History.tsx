import { useAccount } from 'wagmi'
import { useEffect, useState } from 'react'
import { useAaAddress } from '@/lib/queries'
import { fetchAaveHistory, type ParsedEvent } from '@/lib/history'

/**
 * History Page - 操作历史（简约表格样式）
 */
export default function HistoryPage() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const [filterType, setFilterType] = useState<'all' | 'deposit' | 'borrow' | 'withdraw' | 'repay'>('all')
  const [dataList, setDataList] = useState<ParsedEvent[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null)

  // 手动刷新函数
  const handleRefresh = async () => {
    if (!scaAddress || isLoading) return

    setIsLoading(true)
    try {
      const events = await fetchAaveHistory(scaAddress as `0x${string}`)
      setDataList(events)
      setLastFetchTime(new Date())
    } catch (error) {
      console.error('Error fetching Aave history:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // 仅在首次加载时自动获取一次
  useEffect(() => {
    if (!scaAddress || dataList.length > 0) return
    handleRefresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scaAddress])

  const filteredHistory = filterType === 'all' ? dataList : dataList.filter((item) => item.type === filterType)

  const getTypeLabel = (type: string) => {
    const labels = {
      deposit: '充值',
      borrow: '借贷',
      withdraw: '提取',
      repay: '还款',
    }
    return labels[type as keyof typeof labels] || type
  }

  const getStatusLabel = (status: string) => {
    const labels = {
      success: '成功',
      pending: '处理中',
      failed: '失败',
    }
    return labels[status as keyof typeof labels] || status
  }

  if (!isConnected) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">未连接钱包</h2>
          <p className="text-gray-600">请先连接钱包以查看操作历史</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between min-h-20">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">操作历史</h1>
          <p className="text-gray-500 mt-1">查看所有充值、借贷等操作记录</p>
          {lastFetchTime && <p className="text-xs text-gray-400 mt-1">最后更新: {lastFetchTime.toLocaleTimeString()}</p>}
        </div>
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg text-sm transition-colors flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              加载中...
            </>
          ) : (
            <>🔄 刷新数据</>
          )}
        </button>
      </div>

      {/* 筛选器 */}
      <div className="bg-white flex justify-between rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-gray-700">筛选类型：</span>
          {[
            { value: 'all', label: '全部' },
            { value: 'deposit', label: '充值' },
            { value: 'borrow', label: '借贷' },
            { value: 'withdraw', label: '提取' },
            { value: 'repay', label: '还款' },
          ].map((filter) => (
            <button
              key={filter.value}
              onClick={() => setFilterType(filter.value as typeof filterType)}
              className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                filterType === filter.value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="text-xs flex flex-col items-end gap-1">
          <span className="px-2 py-1 bg-green-100 text-green-700 font-medium rounded">Sepolia</span>
          <p className="font-mono text-gray-400">{scaAddress || '加载中...'}</p>
        </div>
      </div>

      {/* 操作统计 */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">操作统计</h3>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">{dataList.length}</p>
            <p className="text-sm text-gray-500 mt-1">总操作数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">{filteredHistory.filter((h) => h.type === 'deposit').length}</p>
            <p className="text-sm text-gray-500 mt-1">充值次数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600">{filteredHistory.filter((h) => h.type === 'borrow').length}</p>
            <p className="text-sm text-gray-500 mt-1">借贷次数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">{filteredHistory.filter((h) => h.status === 'success').length}</p>
            <p className="text-sm text-gray-500 mt-1">成功次数</p>
          </div>
        </div>
      </div>

      {/* 历史记录表格 */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {filteredHistory.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">暂无操作记录</h3>
            <p className="text-gray-500">您还没有进行任何操作</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作类型</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">资产</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">数量</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">交易哈希</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">时间</th>
                  <th className="p-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredHistory.map((item, index) => (
                  <tr key={item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span
                        className={`text-sm font-medium ${
                          item.type === 'deposit'
                            ? 'text-green-600'
                            : item.type === 'borrow'
                            ? 'text-blue-600'
                            : item.type === 'withdraw'
                            ? 'text-orange-600'
                            : 'text-purple-600'
                        }`}
                      >
                        {getTypeLabel(item.type)}
                      </span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900">{item.asset}</span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span className="text-sm font-mono font-semibold text-gray-900">{item.amount}</span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <a
                        href={`https://sepolia.etherscan.io/tx/${item.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:text-blue-800 hover:underline font-mono"
                      >
                        {item.txHash.slice(0, 10)}...{item.txHash.slice(-8)}
                      </a>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-500">
                        {item.timestamp.toLocaleDateString('zh-CN')} {item.timestamp.toLocaleTimeString('zh-CN')}
                      </span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded ${
                          item.status === 'success'
                            ? 'bg-green-100 text-green-800'
                            : item.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {getStatusLabel(item.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
