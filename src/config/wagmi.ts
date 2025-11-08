import { createConfig, http } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { injected } from 'wagmi/connectors'
import { ALCHEMY_API_KEY } from './constants'

// Optional: Uncomment and configure WalletConnect
// import { walletConnect } from 'wagmi/connectors'
// const projectId = 'YOUR_WALLETCONNECT_PROJECT_ID'

export const wagmiConfig = createConfig({
  chains: [sepolia],
  connectors: [
    injected(),
    // walletConnect({ projectId }), // Uncomment if you have WalletConnect project ID
  ],
  transports: {
    // 使用 Alchemy RPC 而不是公共 RPC
    [sepolia.id]: http(`https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`),
  },
})
