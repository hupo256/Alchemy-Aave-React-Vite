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

      {/* 充值组件 */}
      {depositMode === 'smart' ? <SmartAaveDeposit /> : <AaveDeposit />}
    </div>
  )
}
