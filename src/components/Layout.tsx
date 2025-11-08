import { Link, useLocation } from 'react-router-dom'
import { WalletConnect } from '@/components/WalletConnect'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/home', label: '首页', icon: '🏠' },
    { path: '/paymaster', label: '充值', icon: '💰' },
    { path: '/assets', label: '资产', icon: '📊' },
    { path: '/history', label: '历史', icon: '�' },
    { path: '/account', label: '账户', icon: '�' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* 顶部导航栏 */}
      <nav className="bg-white shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16 gap-4 max-w-6xl px-4">
            {/* Logo */}
            <Link to="/home" className="flex items-center space-x-2">
              {/* <div className="text-2xl">💸</div> */}
              <div className="text-2xl">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
              <span className="text-xl font-bold text-gray-800">Aave DeFi</span>
            </Link>

            {/* 导航链接 */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {/* <span className="mr-2">{item.icon}</span> */}
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>

          {/* 移动端导航 */}
          <div className="md:hidden pb-4 flex space-x-2 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                    isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </Link>
              )
            })}
          </div>
        </div>
      </nav>

      {/* 主内容区域 */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>

      {/* 页脚 */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-sm text-gray-600">
            <p className="mb-2">
              Built with{' '}
              <a href="https://www.alchemy.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                Alchemy AA SDK
              </a>
              ,{' '}
              <a href="https://wagmi.sh" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                Wagmi
              </a>
              {' & '}
              <a href="https://viem.sh" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                Viem
              </a>
            </p>
            <p className="text-xs text-gray-500">© 2025 Aave DeFi Platform. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
