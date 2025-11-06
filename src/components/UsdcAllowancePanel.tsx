import React from 'react'

interface UsdcAllowancePanelProps {
  isAllowLoading: boolean
  allowance: bigint | null | undefined
  formatUsdcDisplay: (value?: bigint | null) => string
  handleApprove: (max: boolean) => void
}

export const UsdcAllowancePanel: React.FC<UsdcAllowancePanelProps> = ({
  isAllowLoading,
  allowance,
  formatUsdcDisplay,
  handleApprove,
}) => (
  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-gray-600">当前 USDC 授权（AA → Aave Pool）</div>
        <div className="font-mono text-base">
          {isAllowLoading || allowance == null ? '查询中…' : formatUsdcDisplay(allowance)}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => handleApprove(true)}
          disabled={isAllowLoading}
          className="px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
        >
          一键授权（Max）
        </button>
        <button
          onClick={() => handleApprove(false)}
          disabled={isAllowLoading}
          className="px-3 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 disabled:bg-gray-300"
        >
          重置授权（清零）
        </button>
      </div>
    </div>
    <div className="text-xs text-gray-500 mt-2">* 存款时也会自动处理授权，但你可在此手动预先管理授权额度。</div>
  </div>
)
