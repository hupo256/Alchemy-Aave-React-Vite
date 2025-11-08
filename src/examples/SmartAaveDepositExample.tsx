/**
 * SmartAaveDeposit 组件使用示例
 *
 * 这个文件展示了如何在你的应用中使用 SmartAaveDeposit 组件
 */

import { SmartAaveDeposit } from '@/components/SmartAaveDeposit'
import { WalletConnect } from '@/components/WalletConnect'

export function SmartAaveDepositExample() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">智能 Aave 充值示例</h1>

      {/* 钱包连接 */}
      <div className="mb-8">
        <WalletConnect />
      </div>

      {/* 智能充值组件 */}
      <SmartAaveDeposit />

      {/* 工作流程说明 */}
      <div className="mt-8 bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h2 className="text-xl font-bold mb-4">工作流程</h2>
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">1</div>
            <div>
              <h3 className="font-medium">输入充值金额</h3>
              <p className="text-sm text-gray-600">输入你想充值到 Aave 的 USDC 数量</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">2</div>
            <div>
              <h3 className="font-medium">检查 USDC Supply Cap</h3>
              <p className="text-sm text-gray-600">系统自动检查 USDC 的 Supply Cap 是否已满</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">3</div>
            <div>
              <h3 className="font-medium">智能路由选择</h3>
              <p className="text-sm text-gray-600">
                如果 USDC 可用：直接使用 USDC 充值
                <br />
                如果 USDC 不可用：自动切换到 WETH
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">4</div>
            <div>
              <h3 className="font-medium">自动包装 ETH（如需要）</h3>
              <p className="text-sm text-gray-600">如果选择 WETH 但余额不足，自动将 ETH 包装为 WETH</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">5</div>
            <div>
              <h3 className="font-medium">完成充值</h3>
              <p className="text-sm text-gray-600">授权并充值到 Aave，使用 Account Abstraction 实现批量操作</p>
            </div>
          </div>
        </div>
      </div>

      {/* 代码示例 */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">代码示例</h2>
        <div className="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto">
          <pre className="text-sm">
            <code>{`import { SmartAaveDeposit } from '@/components/SmartAaveDeposit'

function App() {
  return (
    <div>
      <SmartAaveDeposit />
    </div>
  )
}`}</code>
          </pre>
        </div>
      </div>

      {/* 关键特性 */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-bold text-green-900 mb-2">✅ 自动检测</h3>
          <p className="text-sm text-green-800">自动检测 Supply Cap 状态，无需手动判断</p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-bold text-green-900 mb-2">✅ 智能切换</h3>
          <p className="text-sm text-green-800">USDC 不可用时自动切换到 WETH</p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-bold text-green-900 mb-2">✅ 自动包装</h3>
          <p className="text-sm text-green-800">WETH 不足时自动将 ETH 包装为 WETH</p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-bold text-green-900 mb-2">✅ 批量操作</h3>
          <p className="text-sm text-green-800">使用 Account Abstraction 在一个交易中完成多个操作</p>
        </div>
      </div>

      {/* 注意事项 */}
      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h3 className="font-bold text-yellow-900 mb-2">⚠️ 注意事项</h3>
        <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
          <li>确保智能账户有足够的 ETH 支付 Gas 费用（或启用 Paymaster）</li>
          <li>USDC 到 ETH 的换算比例是简化示例，生产环境应使用 Oracle</li>
          <li>首次使用需要授权代币给 Aave Pool</li>
          <li>Supply Cap 检测有 1% 的安全余量</li>
        </ul>
      </div>
    </div>
  )
}
