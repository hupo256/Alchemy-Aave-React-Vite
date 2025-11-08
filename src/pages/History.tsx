import { useAccount } from 'wagmi'
import { useState } from 'react'
import { useAaAddress } from '@/lib/queries'

/**
 * History Page - 操作历史（简约表格样式）
 */
export default function HistoryPage() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  const [filterType, setFilterType] = useState<'all' | 'deposit' | 'borrow' | 'withdraw' | 'repay'>('all')

  // 真实的操作记录
  // 注意：这里应该从区块链查询真实交易，当前是临时数据
  const mockHistory: Array<{
    id: string
    type: 'deposit' | 'borrow' | 'withdraw' | 'repay'
    asset: string
    amount: string
    txHash: string
    timestamp: Date
    status: 'success' | 'pending' | 'failed'
  }> = [
    // 真实交易记录
    {
      id: '1',
      type: 'deposit',
      asset: 'LINK',
      amount: '12.0000',
      txHash: '0x670faec77a751acb01d7bc1ba7b6da2fbb48fb9f43e428e8e108eb7ae1bb12b1',
      timestamp: new Date('2025-11-08T16:18:29'),
      status: 'success',
    },
    {
      id: '2',
      type: 'deposit',
      asset: 'LINK',
      amount: '15.0000',
      txHash: '0x89b6a3fdd54e821f97dd50783fecf102c39fbcc9da2bf26dd1525f33b6d837cd',
      timestamp: new Date('2025-11-10T14:20:00'),
      status: 'success',
    },
    {
      id: '3',
      type: 'borrow',
      asset: 'USDC',
      amount: '120.0000',
      txHash: '0x73f58522b94a3b43f04b759c1b7bf7b77ca5ed4aa7023ec12b5ce53005868021',
      timestamp: new Date('2025-11-10T15:10:00'),
      status: 'success',
    },
  ]

  const filteredHistory = filterType === 'all' ? mockHistory : mockHistory.filter((item) => item.type === filterType)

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

  //   console.log('mockHistory:', filteredHistory)

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800">操作历史</h1>
        <p className="text-gray-500 mt-1">查看所有充值、借贷等操作记录</p>
      </div>

      {/* 账户信息 */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">智能账户地址</p>
            <p className="font-mono text-sm text-gray-800">{scaAddress || '加载中...'}</p>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded">Sepolia</span>
          </div>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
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
      </div>

      {/* 操作统计 */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">操作统计</h3>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-800">{mockHistory.length}</p>
            <p className="text-sm text-gray-500 mt-1">总操作数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">{mockHistory.filter((h) => h.type === 'deposit').length}</p>
            <p className="text-sm text-gray-500 mt-1">充值次数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600">{mockHistory.filter((h) => h.type === 'borrow').length}</p>
            <p className="text-sm text-gray-500 mt-1">借贷次数</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">{mockHistory.filter((h) => h.status === 'success').length}</p>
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
