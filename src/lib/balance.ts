import { createPublicClient, http } from 'viem'
import { sepolia } from 'viem/chains'
import type { Address } from 'viem'

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
})

export async function getBalance(address: Address) {
  return publicClient.getBalance({ address })
}
