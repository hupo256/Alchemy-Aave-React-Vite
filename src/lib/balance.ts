import { createPublicClient, http } from 'viem'
import { sepolia } from 'viem/chains'
import type { Address } from 'viem'
import { ERC20_ABI } from '@/contracts/abis'

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
})

// Get ETH balance
export async function getBalance(address: Address): Promise<bigint>
// Get ERC20 token balance
export async function getBalance(address: Address, tokenAddress: Address): Promise<bigint>
// Implementation
export async function getBalance(address: Address, tokenAddress?: Address): Promise<bigint> {
  if (!tokenAddress) {
    // Native ETH balance
    return publicClient.getBalance({ address })
  }

  // ERC20 token balance
  const balance = await publicClient.readContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
  })

  return balance as bigint
}
