import { formatUnits } from 'viem'
import { InfoIcon, WarningIcon, LightBulbIcon, TrendingUpIcon, CheckCircleIcon } from '@/common/icons'

export interface UserAccountDataLike {
  healthFactor?: bigint | null
  totalDebtBase?: bigint | null
  totalCollateralBase?: bigint | null
  availableBorrowsBase?: bigint | null
  currentLiquidationThreshold?: number | null
}

interface HealthBadgeProps {
  hf: number | null
  userAccountData?: UserAccountDataLike | null
  compact?: boolean
}

export function HealthBadge({ hf, userAccountData, compact = false }: HealthBadgeProps) {
  const noDebt = userAccountData?.totalDebtBase === 0n || userAccountData?.totalDebtBase == null

  function getStatus(hfValue: number | null) {
    if (hfValue === null || hfValue === Infinity || noDebt) {
      return { color: 'text-gray-400', bgColor: 'bg-gray-700', label: '无债务', Icon: InfoIcon }
    }
    if (hfValue < 1.1) return { color: 'text-red-400', bgColor: 'bg-red-900/50', label: '危险', Icon: WarningIcon }
    if (hfValue < 1.5) return { color: 'text-orange-400', bgColor: 'bg-orange-900/50', label: '警告', Icon: LightBulbIcon }
    if (hfValue < 2) return { color: 'text-yellow-400', bgColor: 'bg-yellow-900/50', label: '一般', Icon: TrendingUpIcon }
    return { color: 'text-green-400', bgColor: 'bg-green-900/50', label: '健康', Icon: CheckCircleIcon }
  }

  const status = getStatus(hf)
  const displayValue = hf === null || hf === Infinity ? '∞' : hf.toFixed(2)

  if (compact) {
    return (
      <div className={`bg-gradient-to-br from-blue-900/40 to-blue-800/30 rounded-xl p-5 border border-blue-700/50`}>
        <div className="flex items-center gap-2 mb-3">
          <status.Icon className="h-5 w-5" />
          <p className="text-sm text-blue-400 font-semibold">健康因子</p>
        </div>
        <p className="text-3xl font-bold text-blue-300 mb-1">{displayValue}</p>
        <p className="text-xs text-gray-400">{status.label}</p>
      </div>
    )
  }

  return (
    <div className={`${status.bgColor} border-2 ${status.color.replace('text-', 'border-')} rounded-xl p-6 shadow-lg`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <status.Icon className="h-8 w-8" />
          </div>
          <div>
            <div className="text-sm font-semibold text-gray-300">Aave 健康因子</div>
            <div className={`text-3xl font-bold ${status.color}`}>{displayValue}</div>
          </div>
        </div>
        <div className="justify-self-end">
          <div
            className={`px-4 py-2 text-center rounded-full text-sm  font-semibold ${status.bgColor} ${
              status.color
            } border ${status.color.replace('text-', 'border-')}`}
          >
            {status.label}
          </div>
          <div className="text-xs text-gray-400 mt-2 flex items-center gap-1">
            {hf && hf < 2 && hf !== Infinity ? (
              <>
                <WarningIcon className="h-3 w-3 text-red-400" />
                <span>建议增加抵押品或偿还部分债务</span>
              </>
            ) : hf !== null && hf !== Infinity ? (
              <>
                <CheckCircleIcon className="h-3 w-3 text-green-400" />
                <span>借贷状态健康</span>
              </>
            ) : (
              <>
                <InfoIcon className="h-3 w-3 text-gray-400" />
                <span>暂无债务</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 详细数据（如果有 userAccountData） */}
      {userAccountData && (
        <div className="mt-4 pt-4 border-t border-gray-600 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
            <div className="text-xs text-gray-400 mb-1">总抵押品 (USD)</div>
            <div className="text-xl font-bold text-white">
              ${userAccountData.totalCollateralBase ? parseFloat(formatUnits(userAccountData.totalCollateralBase, 8)).toFixed(2) : '0.00'}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
            <div className="text-xs text-gray-400 mb-1">总债务 (USD)</div>
            <div className="text-xl font-bold text-white">
              ${userAccountData.totalDebtBase ? parseFloat(formatUnits(userAccountData.totalDebtBase, 8)).toFixed(2) : '0.00'}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
            <div className="text-xs text-gray-400 mb-1">可借额度 (USD)</div>
            <div className="text-xl font-bold text-white">
              ${userAccountData.availableBorrowsBase ? parseFloat(formatUnits(userAccountData.availableBorrowsBase, 8)).toFixed(2) : '0.00'}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
            <div className="text-xs text-gray-400 mb-1">清算阈值</div>
            <div className="text-xl font-bold text-white">
              {userAccountData.currentLiquidationThreshold ? (Number(userAccountData.currentLiquidationThreshold) / 100).toFixed(0) : '0'}%
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
