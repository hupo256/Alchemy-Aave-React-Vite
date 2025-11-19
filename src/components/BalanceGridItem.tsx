import { formatUnits } from 'viem'
import type { BalanceAssetType } from '@/common/balanceGridConfig'

export interface BalanceGridItemProps {
  /** 资产标识符 */
  assetId: BalanceAssetType
  /** 显示标签 */
  label: string
  /** 余额值 */
  balance: bigint | null | undefined
  /** 小数位数 */
  decimals: number
}

/**
 * 余额网格项组件
 * 用于 Account 页面中的余额网格显示
 */
export function BalanceGridItem({ label, balance, decimals }: BalanceGridItemProps) {
  const formatBalance = (balance: bigint | null | undefined, decimals: number = 18) => {
    if (balance == null) return '0.000000'
    return parseFloat(formatUnits(balance, decimals)).toFixed(6)
  }

  return (
    <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className="text-xl font-bold text-white">{formatBalance(balance, decimals)}</div>
    </div>
  )
}

export interface BalanceGridProps {
  /** 资产配置数组 */
  assets: Array<{
    id: BalanceAssetType
    label: string
    balance: bigint | null | undefined
    decimals: number
  }>
  /** 网格列数，默认 2 */
  columns?: number
}

/**
 * 余额网格组件
 * 用于显示多个资产的余额网格
 */
export function BalanceGrid({ assets, columns = 2 }: BalanceGridProps) {
  const gridColsClass = columns === 2 ? 'grid-cols-2' : columns === 3 ? 'grid-cols-3' : 'grid-cols-4'
  
  return (
    <div className={`grid ${gridColsClass} gap-3`}>
      {assets.map((asset) => (
        <BalanceGridItem
          key={asset.id}
          assetId={asset.id}
          label={asset.label}
          balance={asset.balance}
          decimals={asset.decimals}
        />
      ))}
    </div>
  )
}

