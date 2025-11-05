import { createPublicClient, http, encodeFunctionData } from 'viem'
import { sepolia } from 'viem/chains'
import type { Address } from 'viem'

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
})

export const ERC20_ABI = [
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
] as const

export async function getAllowance(token: Address, owner: Address, spender: Address): Promise<bigint> {
  return publicClient.readContract({
    address: token,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [owner, spender],
  }) as Promise<bigint>
}

export function buildApproveCall(token: Address, spender: Address, amount: bigint) {
  return {
    to: token,
    data: encodeFunctionData({
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [spender, amount],
    }) as `0x${string}`,
  }
}

export const MAX_UINT256 = (1n << 256n) - 1n

export async function getErc20Balance(token: Address, owner: Address): Promise<bigint> {
  return publicClient.readContract({
    address: token,
    abi: [
      {
        name: 'balanceOf',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ name: 'account', type: 'address' }],
        outputs: [{ name: '', type: 'uint256' }],
      },
    ] as const,
    functionName: 'balanceOf',
    args: [owner],
  }) as Promise<bigint>
}

export async function getTokenDecimals(token: Address): Promise<number> {
  return publicClient.readContract({
    address: token,
    abi: [
      {
        name: 'decimals',
        type: 'function',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ name: '', type: 'uint8' }],
      },
    ] as const,
    functionName: 'decimals',
    args: [],
  }) as Promise<number>
}

export async function getTokenSymbol(token: Address): Promise<string> {
  return publicClient.readContract({
    address: token,
    abi: [
      {
        name: 'symbol',
        type: 'function',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ name: '', type: 'string' }],
      },
    ] as const,
    functionName: 'symbol',
    args: [],
  }) as Promise<string>
}

export async function getTotalSupply(token: Address): Promise<bigint> {
  return publicClient.readContract({
    address: token,
    abi: [
      {
        name: 'totalSupply',
        type: 'function',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ name: '', type: 'uint256' }],
      },
    ] as const,
    functionName: 'totalSupply',
    args: [],
  }) as Promise<bigint>
}
