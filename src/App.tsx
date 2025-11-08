import { WagmiProvider } from './providers/WagmiProvider'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Account } from './pages/Account'
import Paymaster from './pages/Paymaster'
import Assets from './pages/Assets'
import History from './pages/History'

function App() {
  return (
    <WagmiProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/account" element={<Account />} />
            <Route path="/paymaster" element={<Paymaster />} />
            <Route path="/assets" element={<Assets />} />
            <Route path="/history" element={<History />} />
            {/* 404 页面 */}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </WagmiProvider>
  )
}

export default App
