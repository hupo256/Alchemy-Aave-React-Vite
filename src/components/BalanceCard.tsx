import { formatUnits } from 'viem'

interface BalanceCardProps {
  label: string
  value: bigint | null | undefined
  decimals: number
  icon: string
  description?: string
  displayDecimals?: number
}

/**
 * 余额卡片组件 - 显示单个资产的余额
 */
export function BalanceCard({ label, value, decimals, icon, description, displayDecimals = 2 }: BalanceCardProps) {
  const displayValue = value != null ? parseFloat(formatUnits(value, decimals)).toFixed(displayDecimals) : '--'

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-800">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-400">{label}</span>
        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
          <span className="text-lg">{icon}</span>
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-100">{displayValue}</p>
      <p className="text-xs text-gray-400 mt-1">{description || label}</p>
    </div>
  )
}

interface BalanceGridProps {
  assets: Array<{
    id: string
    label: string
    balance: bigint | null | undefined
    decimals: number
    icon: string
    description?: string
  }>
}

/**
 * 余额卡片网格 - 显示多个资产的余额
 */
export function BalanceGrid({ assets }: BalanceGridProps) {
  return (
    <div className="grid grid-cols-4 gap-4">
      {assets.map((asset) => (
        <BalanceCard
          key={asset.id}
          label={asset.label}
          value={asset.balance}
          decimals={asset.decimals}
          icon={asset.icon}
          description={asset.description}
          displayDecimals={asset.decimals === 6 ? 2 : 4}
        />
      ))}
    </div>
  )
}
