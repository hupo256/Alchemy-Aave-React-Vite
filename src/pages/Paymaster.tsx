import { SimpleAaveDeposit } from '@/components/SimpleAaveDeposit'
import { AaveBorrow } from '@/components/AaveBorrow'

export default function PaymasterPage() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-12">
      {/* 充值区域 */}
      <SimpleAaveDeposit />

      {/* 借贷区域 */}
      <AaveBorrow />
    </div>
  )
}
