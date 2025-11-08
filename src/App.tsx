import { WagmiProvider } from './providers/WagmiProvider'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Deposit } from './pages/Deposit'
import { Account } from './pages/Account'
import { Details } from './pages/Details'
import Paymaster from './pages/Paymaster'

function App() {
  return (
    <WagmiProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/deposit" element={<Deposit />} />
            <Route path="/account" element={<Account />} />
            <Route path="/details" element={<Details />} />
            <Route path="/paymaster" element={<Paymaster />} />
            {/* 404 页面 */}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </WagmiProvider>
  )
}

export default App
