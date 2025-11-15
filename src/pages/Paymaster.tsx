import { AaveDeposit } from '@/components/AaveDeposit'
// import { AaveDeposit } from '@/components/AaveDeposit'
import { AaveBorrow } from '@/components/AaveBorrow'
import { AaveRepay } from '@/components/AaveRepay'
import { AaveWithdraw } from '@/components/AaveWithdraw'

export default function PaymasterPage() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-12">
      {/* 充值区域 */}
      {/* <AaveDeposit /> */}
      <AaveDeposit />

      {/* 借贷区域 */}
      <AaveBorrow />

      {/* 还款区域 */}
      <AaveRepay />

      {/* 提现区域 */}
      <AaveWithdraw />
    </div>
  )
}
