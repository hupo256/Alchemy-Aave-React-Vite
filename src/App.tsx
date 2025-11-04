import { WagmiProvider } from './providers/WagmiProvider'
import { WalletConnect } from './components/WalletConnect'
import { StatusBar } from './components/StatusBar'
import { AccountInfo } from './components/AccountInfo'
import { AaveDeposit } from './components/AaveDeposit'

function App() {
  return (
    <WagmiProvider>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4 py-8">
          <header className="text-center mb-6">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">SimpleAccount + Aave V3</h1>
            <p className="text-gray-600">Account Abstraction Demo with Supertransaction on Sepolia</p>
          </header>

          <div className="max-w-4xl mx-auto space-y-6">
            <StatusBar />
            <AaveDeposit />
            <WalletConnect />
            <AccountInfo />
          </div>

          <footer className="text-center mt-12 text-sm text-gray-500">
            <p>Built with Alchemy AA SDK, Pimlico, Wagmi & Viem</p>
          </footer>
        </div>
      </div>
    </WagmiProvider>
  )
}

export default App
