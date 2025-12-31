import { useAccount } from 'wagmi'
import { useEffect, useMemo, useState } from 'react'
import { UI } from '@/common/uiText'
import { etherscanTx } from '@/common/urls'
import { useAaAddress } from '@/lib/queries'
import { useAaveHistory } from '@/lib/history'

/**
 * History Page - 操作历史（简约表格样式）
 */
export default function HistoryPage() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const [filterType, setFilterType] = useState<'all' | 'deposit' | 'borrow' | 'withdraw' | 'repay'>('all')
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10
  const {
    data: historyData = [],
    isFetching,
    refetch,
    dataUpdatedAt,
    isFetched,
  } = useAaveHistory(scaAddress ? (scaAddress as `0x${string}`) : undefined)
  const lastFetchTime = dataUpdatedAt ? new Date(dataUpdatedAt) : null

  const handleRefresh = () => {
    if (!scaAddress || isFetching) return
    refetch()
  }

  const filteredHistory = useMemo(
    () => (filterType === 'all' ? historyData : historyData.filter((item) => item.type === filterType)),
    [filterType, historyData]
  )

  // 过滤条件或数据变化时自动回到第一页，避免在渲染期间直接 setState 造成死循环
  useEffect(() => {
    setPage(1)
  }, [filterType, historyData.length])

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE))
  const pagedHistory = useMemo(() => filteredHistory.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filteredHistory, page])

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
          <h2 className="text-2xl font-bold text-gray-100 mb-2">未连接钱包</h2>
          <p className="text-gray-400">请先连接钱包以查看操作历史</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div className="h-[84px]">
          <h1 className="text-3xl font-bold text-gray-100">操作历史</h1>
          <p className="text-gray-400 mt-1">查看所有充值、借贷等操作记录</p>
          {lastFetchTime && <p className="text-xs text-gray-400 mt-1">最后更新: {lastFetchTime.toLocaleTimeString()}</p>}
        </div>
        <button
          onClick={handleRefresh}
          disabled={isFetching || !scaAddress}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg text-sm transition-colors flex items-center gap-2"
        >
          {isFetching ? (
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
            <>刷新数据</>
          )}
        </button>
      </div>

      {/* 操作统计 */}
      <div className="bg-[#1a1f2e] rounded-lg border border-gray-800 p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">操作统计</h3>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-100">{historyData.length}</p>
            <p className="text-sm text-gray-400 mt-1">总操作数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-400">{filteredHistory.filter((h) => h.type === 'deposit').length}</p>
            <p className="text-sm text-gray-400 mt-1">充值次数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-400">{filteredHistory.filter((h) => h.type === 'borrow').length}</p>
            <p className="text-sm text-gray-400 mt-1">借贷次数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-400">{filteredHistory.filter((h) => h.status === 'success').length}</p>
            <p className="text-sm text-gray-400 mt-1">成功次数</p>
          </div>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="bg-[#1a1f2e] flex justify-between rounded-lg border border-gray-800 p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-gray-300">筛选类型：</span>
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
                filterType === filter.value ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="text-xs flex flex-col items-end gap-1">
          <span className="px-2 py-1 bg-green-100 text-green-700 font-medium rounded">{UI.CHAIN_NAME}</span>
          <p className="font-mono text-gray-400">{scaAddress || '加载中...'}</p>
        </div>
      </div>

      {/* 历史记录表格 */}
      <div className="bg-[#1a1f2e] rounded-lg border border-gray-800 overflow-hidden">
        {filteredHistory.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-xl font-semibold text-gray-100 mb-2">{isFetching && !isFetched ? '加载中…' : '暂无操作记录'}</h3>
            <p className="text-gray-400">{isFetching && !isFetched ? '正在获取历史记录，请稍候' : '您还没有进行任何操作'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-800 w-full">
              <thead className="bg-gray-900/50">
                <tr>
                  <th className="p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">操作类型</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">资产</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">数量</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">交易哈希</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">时间</th>
                  <th className="p-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {pagedHistory.map((item, index) => (
                  <tr key={item.id} className={index % 2 === 0 ? 'bg-[#1a1f2e]' : 'bg-gray-900/30'}>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span
                        className={`text-sm font-medium ${
                          item.type === 'deposit'
                            ? 'text-green-400'
                            : item.type === 'borrow'
                            ? 'text-blue-400'
                            : item.type === 'withdraw'
                            ? 'text-orange-400'
                            : 'text-purple-400'
                        }`}
                      >
                        {getTypeLabel(item.type)}
                      </span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-200">{item.asset}</span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span className="text-sm font-mono font-semibold text-gray-100">{item.amount}</span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      {item.status === 'failed' || item.txHash === '0x0' ? (
                        <span className="text-sm text-gray-500 font-mono">-</span>
                      ) : (
                        <a
                          href={etherscanTx(item.txHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-400 hover:text-blue-300 hover:underline font-mono"
                        >
                          {item.txHash.slice(0, 10)}...{item.txHash.slice(-8)}
                        </a>
                      )}
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-400">
                        {item.timestamp.toLocaleDateString('zh-CN')} {item.timestamp.toLocaleTimeString('zh-CN')}
                      </span>
                    </td>
                    <td className="p-3 py-4 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded ${
                          item.status === 'success'
                            ? 'bg-green-900/30 text-green-400 border border-green-700'
                            : item.status === 'pending'
                            ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-700'
                            : 'bg-red-900/30 text-red-400 border border-red-700'
                        }`}
                      >
                        {getStatusLabel(item.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* 分页器 */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800 bg-gray-900/40">
              <div className="text-xs text-gray-400">
                共 {filteredHistory.length} 条记录，每页 {PAGE_SIZE} 条，当前第 {page}/{totalPages} 页
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded border border-gray-700 text-xs text-gray-200 disabled:text-gray-500 disabled:border-gray-700 hover:bg-gray-800"
                >
                  上一页
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded border border-gray-700 text-xs text-gray-200 disabled:text-gray-500 disabled:border-gray-700 hover:bg-gray-800"
                >
                  下一页
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
