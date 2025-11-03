import { createPublicClient, http } from 'viem'
import { sepolia } from 'viem/chains'
import type { Address } from 'viem'
import { USDC_ADDRESS } from '@/config/constants'

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
})

const usdcAbi = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
]

export async function getUsdcBalance(address: Address) {
  return publicClient.readContract({
    address: USDC_ADDRESS,
    abi: usdcAbi,
    functionName: 'balanceOf',
    args: [address],
  }) as Promise<bigint>
}
