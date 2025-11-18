import { InfoIcon, WarningIcon, LightBulbIcon, TrendingUpIcon, CheckCircleIcon } from '@/common/icons'

export function getHealthFactorStatus(hf: number | null, userAccountData?: { totalDebtBase?: bigint | null } | null) {
  const noDebt = userAccountData?.totalDebtBase === 0n || userAccountData?.totalDebtBase == null

  if (hf === null || hf === Infinity || noDebt) return { color: 'text-gray-400', bgColor: 'bg-gray-700', label: '无债务', Icon: InfoIcon }
  if (hf < 1.1) return { color: 'text-red-400', bgColor: 'bg-red-900/50', label: '危险', Icon: WarningIcon }
  if (hf < 1.5) return { color: 'text-orange-400', bgColor: 'bg-orange-900/50', label: '警告', Icon: LightBulbIcon }
  if (hf < 2) return { color: 'text-yellow-400', bgColor: 'bg-yellow-900/50', label: '一般', Icon: TrendingUpIcon }
  return { color: 'text-green-400', bgColor: 'bg-green-900/50', label: '健康', Icon: CheckCircleIcon }
}
