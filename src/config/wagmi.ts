import { createConfig, http } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { injected } from 'wagmi/connectors'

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
    [sepolia.id]: http(),
  },
})
