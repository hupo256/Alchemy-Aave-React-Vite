import { formatUnits } from 'viem'
import { ASSETS_META } from '@/common/assetsMeta'
import { DollarIcon, CircleIcon, LinkIcon, LightningIcon } from '@/common/icons'

interface AssetOption {
  id: string
  label: string
  balance?: bigint | null
  debt?: bigint | null // 用于还款场景
  decimals: number
  bgColor: string
}

interface AssetSelectorProps {
  label: string
  selectedToken: string
  onSelectToken: (token: string) => void
  assets: AssetOption[]
  disabled?: boolean
  /** 选择按钮的颜色主题 (orange/green/indigo) */
  colorScheme?: 'orange' | 'green' | 'indigo'
  /** 是否显示债务信息 */
  showDebt?: boolean
}

function getIconComponent(iconName: string) {
  const iconMap: Record<string, React.FC<{ className?: string }>> = {
    DollarIcon,
    CircleIcon,
    LinkIcon,
    LightningIcon,
  }
  return iconMap[iconName] || DollarIcon
}

export function AssetSelector({
  label,
  selectedToken,
  onSelectToken,
  assets,
  disabled = false,
  colorScheme = 'orange',
  showDebt = false,
}: AssetSelectorProps) {
  const colorMap = {
    orange: 'border-orange-500 bg-orange-900/30 text-orange-400',
    green: 'border-green-500 bg-green-900/30 text-green-400',
    indigo: 'border-indigo-500 bg-indigo-900/30 text-indigo-400',
  }

  const selectedColor = colorMap[colorScheme]

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-gray-100">{label}</label>
      <div className="grid grid-cols-4 gap-3">
        {assets.map(({ id, label: assetLabel, balance, debt, decimals, bgColor }) => {
          // 从 ASSETS_META 获取对应资产的图标信息
          const assetMeta = ASSETS_META.find((a) => a.id === id)
          const IconComponent = assetMeta ? getIconComponent(assetMeta.iconName) : null

          return (
            <button
              key={id}
              onClick={() => onSelectToken(id)}
              disabled={disabled}
              className={`p-4 rounded-xl border-2 transition-all ${
                selectedToken === id ? `${selectedColor} scale-105` : 'border-gray-700 bg-gray-800 hover:border-gray-600'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 ${bgColor} rounded-full flex items-center justify-center`}>
                  {IconComponent ? <IconComponent className="h-6 w-6" /> : <span className="font-semibold text-sm">{id}</span>}
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className={`font-semibold ${selectedToken === id ? 'text-current' : 'text-gray-100'}`}>{assetLabel}</div>
                  {balance != null && (
                    <div className="text-xs text-gray-400 truncate">
                      余额: {parseFloat(formatUnits(balance, decimals)).toFixed(decimals === 6 ? 2 : 4)}
                    </div>
                  )}
                  {showDebt && debt != null && (
                    <div className="text-xs font-semibold text-red-600 truncate">
                      债务: {parseFloat(formatUnits(debt, decimals)).toFixed(decimals === 6 ? 2 : 4)}
                    </div>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
