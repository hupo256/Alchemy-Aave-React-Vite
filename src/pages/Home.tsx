import { Link } from 'react-router-dom'

export function Home() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">欢迎使用 Aave DeFi 平台</h1>
        <p className="text-xl text-gray-600 mb-8">基于 Account Abstraction 的智能充值解决方案</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* 充值卡片 */}
        <Link to="/deposit" className="group">
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">💰</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-blue-600">智能充值</h3>
            <p className="text-gray-600 text-sm">自动检测 Supply Cap，智能切换资产充值到 Aave</p>
          </div>
        </Link>

        {/* 账户卡片 */}
        <Link to="/account" className="group">
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">👤</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-blue-600">账户管理</h3>
            <p className="text-gray-600 text-sm">查看智能账户地址、余额和交易历史</p>
          </div>
        </Link>

        {/* 详情卡片 */}
        <Link to="/details" className="group">
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-blue-600">资产详情</h3>
            <p className="text-gray-600 text-sm">查看 Aave 市场数据、Supply Cap 和利率信息</p>
          </div>
        </Link>

        {/* 传统充值 */}
        <a href="https://app.aave.com" target="_blank" rel="noopener noreferrer" className="group">
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">🔗</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-blue-600">Aave 官网</h3>
            <p className="text-gray-600 text-sm">访问 Aave 官方平台了解更多信息</p>
          </div>
        </a>
      </div>

      {/* 特性介绍 */}
      <div className="bg-white rounded-lg shadow-md p-8 mt-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">核心特性</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-3xl mb-3">✅</div>
            <h3 className="font-bold text-lg mb-2">自动检测</h3>
            <p className="text-gray-600 text-sm">实时检测资产 Supply Cap 状态，无需手动判断</p>
          </div>
          <div>
            <div className="text-3xl mb-3">🔄</div>
            <h3 className="font-bold text-lg mb-2">智能切换</h3>
            <p className="text-gray-600 text-sm">USDC 不可用时自动切换到 WETH，确保充值成功</p>
          </div>
          <div>
            <div className="text-3xl mb-3">⚡</div>
            <h3 className="font-bold text-lg mb-2">批量操作</h3>
            <p className="text-gray-600 text-sm">使用 Account Abstraction 减少交易步骤和 Gas 费用</p>
          </div>
        </div>
      </div>

      {/* 使用统计 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-6 text-white">
          <div className="text-3xl font-bold mb-2">10K+</div>
          <div className="text-sm opacity-90">总交易次数</div>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-6 text-white">
          <div className="text-3xl font-bold mb-2">$2M+</div>
          <div className="text-sm opacity-90">总充值金额</div>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md p-6 text-white">
          <div className="text-3xl font-bold mb-2">99.9%</div>
          <div className="text-sm opacity-90">成功率</div>
        </div>
      </div>
    </div>
  )
}
