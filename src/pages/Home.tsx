import { Link } from 'react-router-dom'
import { UI } from '@/common/uiText'

export function Home() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-100 mb-4">{UI.HOME_WELCOME_TITLE}</h1>
        <p className="text-xl text-gray-400 mb-8">{UI.HOME_SUBTITLE}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* 充值卡片 */}
        <Link to="/deposit" className="group">
          <div className="bg-[#1a1f2e] border border-gray-800 rounded-lg p-6 hover:border-blue-500 transition-all">
            <div className="text-4xl mb-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-12 text-blue-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-100 mb-2 group-hover:text-blue-400">{UI.HOME_CARD_DEPOSIT_TITLE}</h3>
            <p className="text-gray-400 text-sm">{UI.HOME_FEATURE_AUTOSWITCH}</p>
          </div>
        </Link>

        {/* 账户卡片 */}
        <Link to="/account" className="group">
          <div className="bg-[#1a1f2e] border border-gray-800 rounded-lg p-6 hover:border-blue-500 transition-all">
            <div className="text-4xl mb-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-12 text-green-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-100 mb-2 group-hover:text-green-400">{UI.HOME_CARD_ACCOUNT_TITLE}</h3>
            <p className="text-gray-400 text-sm">查看智能账户地址、余额和交易历史</p>
          </div>
        </Link>

        {/* 详情卡片 */}
        <Link to="/details" className="group">
          <div className="bg-[#1a1f2e] border border-gray-800 rounded-lg p-6 hover:border-blue-500 transition-all">
            <div className="text-4xl mb-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-12 text-purple-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-100 mb-2 group-hover:text-purple-400">{UI.HOME_CARD_DETAILS_TITLE}</h3>
            <p className="text-gray-400 text-sm">查看 Aave 市场数据、Supply Cap 和利率信息</p>
          </div>
        </Link>

        {/* 传统充值 */}
        <a href="https://app.aave.com" target="_blank" rel="noopener noreferrer" className="group">
          <div className="bg-[#1a1f2e] border border-gray-800 rounded-lg p-6 hover:border-blue-500 transition-all">
            <div className="text-4xl mb-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-12 text-orange-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-100 mb-2 group-hover:text-orange-400">{UI.HOME_CARD_AAVE_TITLE}</h3>
            <p className="text-gray-400 text-sm">访问 Aave 官方平台了解更多信息</p>
          </div>
        </a>
      </div>

      {/* 特性介绍 */}
      <div className="bg-[#1a1f2e] border border-gray-800 rounded-lg p-8 mt-8">
        <h2 className="text-2xl font-bold text-gray-100 mb-6">核心特性</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-3xl mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-10 w-10 text-green-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="font-bold text-lg mb-2 text-gray-100">自动检测</h3>
            <p className="text-gray-400 text-sm">实时检测资产 Supply Cap 状态，无需手动判断</p>
          </div>
          <div>
            <div className="text-3xl mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-10 w-10 text-blue-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </div>
            <h3 className="font-bold text-lg mb-2 text-gray-100">智能切换</h3>
            <p className="text-gray-400 text-sm">USDC 不可用时自动切换到 WETH，确保充值成功</p>
          </div>
          <div>
            <div className="text-3xl mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-10 w-10 text-yellow-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="font-bold text-lg mb-2 text-gray-100">批量操作</h3>
            <p className="text-gray-400 text-sm">使用 Account Abstraction 减少交易步骤和 Gas 费用</p>
          </div>
        </div>
      </div>

      {/* 使用统计 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-6 text-white border border-blue-500/30">
          <div className="text-3xl font-bold mb-2">10K+</div>
          <div className="text-sm opacity-90">总交易次数</div>
        </div>
        <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-lg p-6 text-white border border-green-500/30">
          <div className="text-3xl font-bold mb-2">$2M+</div>
          <div className="text-sm opacity-90">总充值金额</div>
        </div>
        <div className=" bg-gradient-to-br from-purple-600 to-purple-700 rounded-lg p-6 text-white border border-purple-500/30">
          <div className="text-3xl font-bold mb-2">99.9%</div>
          <div className="text-sm opacity-90">成功率</div>
        </div>

        <div className=" animate-pulse w-auto rounded h-20 bg-gray-400" />
      </div>
    </div>
  )
}
