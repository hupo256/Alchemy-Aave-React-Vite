import { SmartAaveDeposit } from '@/components/SmartAaveDeposit'
import { AaveDeposit } from '@/components/AaveDeposit'
import { useState } from 'react'

export function Deposit() {
  const [depositMode, setDepositMode] = useState<'smart' | 'traditional'>('smart')

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">充值到 Aave</h1>
        <p className="text-gray-600">选择充值模式，开始存入资产</p>
      </div>

      {/* 模式切换 */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => setDepositMode('smart')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              depositMode === 'smart' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            🤖 智能充值
          </button>
          <button
            onClick={() => setDepositMode('traditional')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              depositMode === 'traditional' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            📝 传统充值
          </button>
        </div>
      </div>

      {/* 模式说明 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`p-4 rounded-lg border-2 ${depositMode === 'smart' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
          <h3 className="font-bold text-lg mb-2">🤖 智能充值</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>✅ 自动检测 Supply Cap</li>
            <li>✅ 智能切换 USDC/WETH</li>
            <li>✅ 自动包装 ETH</li>
            <li>✅ 批量操作节省 Gas</li>
          </ul>
        </div>
        <div className={`p-4 rounded-lg border-2 ${depositMode === 'traditional' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
          <h3 className="font-bold text-lg mb-2">📝 传统充值</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• 手动选择资产</li>
            <li>• 手动授权和充值</li>
            <li>• 支持多种资产</li>
            <li>• 灵活控制每一步</li>
          </ul>
        </div>
      </div>

      {/* 充值组件 */}
      {depositMode === 'smart' ? <SmartAaveDeposit /> : <AaveDeposit />}
    </div>
  )
}
