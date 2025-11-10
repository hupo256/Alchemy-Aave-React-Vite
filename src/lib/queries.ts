import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Address } from 'viem'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
import { getAllowance, getErc20Balance } from '@/lib/erc20'
import { createAASmartAccount } from '@/lib/aa'
import { AAVE_V3_POOL_ADDRESS, USDC_ADDRESS, AAVE_AUSDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS } from '@/config/constants'

export const qk = {
  aaAddress: (eoa?: Address | null) => ['aa-address', eoa] as const,
  eth: (addr?: Address | null) => ['eth', addr] as const,
  erc20: (token?: Address | null, addr?: Address | null) => ['erc20', token, addr] as const,
  allowance: (token?: Address | null, owner?: Address | null, spender?: Address | null) => ['allowance', token, owner, spender] as const,
}

export function useAaAddress(eoa?: Address | null) {
  return useQuery({
    queryKey: qk.aaAddress(eoa),
    enabled: Boolean(eoa),
    queryFn: async () => {
      const client = await createAASmartAccount(eoa as Address)
      return client.account?.address as Address
    },
    staleTime: Infinity,
    gcTime: Infinity,
  })
}

export function useEthBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.eth(addr),
    enabled: Boolean(addr),
    queryFn: () => getBalance(addr as Address),
    // 关闭自动轮询，改为手动刷新
  })
}

export function useUsdcBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.erc20(USDC_ADDRESS as Address, addr),
    enabled: Boolean(addr),
    queryFn: () => getUsdcBalance(addr as Address),
    // 关闭自动轮询，改为手动刷新
  })
}

export function useDaiBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.erc20(DAI_ADDRESS as Address, addr),
    enabled: Boolean(addr),
    queryFn: () => getBalance(addr as Address, DAI_ADDRESS as Address),
    // 关闭自动轮询，改为手动刷新
  })
}

export function useLinkBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.erc20(LINK_ADDRESS as Address, addr),
    enabled: Boolean(addr),
    queryFn: () => getBalance(addr as Address, LINK_ADDRESS as Address),
    // 关闭自动轮询，改为手动刷新
  })
}

export function useAllowanceUSDC(owner?: Address | null, spender: Address = AAVE_V3_POOL_ADDRESS as Address) {
  return useQuery({
    queryKey: qk.allowance(USDC_ADDRESS as Address, owner, spender),
    enabled: Boolean(owner),
    queryFn: () => getAllowance(USDC_ADDRESS as Address, owner as Address, spender),
    // refetchInterval: 10_000,
  })
}

// Query Aave aToken balances (interest-bearing tokens representing deposits)
export function useAaveLinkBalance(addr?: Address | null) {
  const aLinkToken = (import.meta.env.VITE_AAVE_ALINK_ADDRESS || '0x3FfAf50D4F4E96eB78f2407c090b72e86eCaed24') as Address
  return useQuery({
    queryKey: qk.erc20(aLinkToken, addr),
    enabled: !!addr && !!aLinkToken,
    queryFn: () => getErc20Balance(aLinkToken, addr as Address),
  })
}

export function useAaveDaiBalance(addr?: Address | null) {
  const aDaiToken = (import.meta.env.VITE_AAVE_ADAI_ADDRESS || '0x29598b72eb5CeBd806C5dCD549490FdA35B13cD8') as Address
  return useQuery({
    queryKey: qk.erc20(aDaiToken, addr),
    enabled: !!addr && !!aDaiToken,
    queryFn: () => getErc20Balance(aDaiToken, addr as Address),
  })
}

export function useAaveWethBalance(addr?: Address | null) {
  const aWethToken = (import.meta.env.VITE_AAVE_AWETH_ADDRESS || '0x5b071b590a59395fE4025A0Ccc1FcC931AAc1830') as Address
  return useQuery({
    queryKey: qk.erc20(aWethToken, addr),
    enabled: !!addr && !!aWethToken,
    queryFn: () => getErc20Balance(aWethToken, addr as Address),
  })
}

export function useATokenBalance(addr?: Address | null) {
  const aToken = (AAVE_AUSDC_ADDRESS || '') as Address
  return useQuery({
    queryKey: qk.erc20(aToken, addr),
    enabled: Boolean(addr && AAVE_AUSDC_ADDRESS),
    queryFn: () => getErc20Balance(aToken, addr as Address),
    // 关闭自动轮询，改为手动刷新
  })
}

export function useInvalidate() {
  const qc = useQueryClient()
  return {
    balances: (addr?: Address | null) => {
      qc.invalidateQueries({ queryKey: qk.eth(addr) })
      qc.invalidateQueries({ queryKey: qk.erc20(USDC_ADDRESS as Address, addr) })
      if (AAVE_AUSDC_ADDRESS) qc.invalidateQueries({ queryKey: qk.erc20(AAVE_AUSDC_ADDRESS as Address, addr) })
    },
    allowanceUSDC: (owner?: Address | null, spender: Address = AAVE_V3_POOL_ADDRESS as Address) =>
      qc.invalidateQueries({ queryKey: qk.allowance(USDC_ADDRESS as Address, owner, spender) }),
    aaAddress: (eoa?: Address | null) => qc.invalidateQueries({ queryKey: qk.aaAddress(eoa) }),
  }
}

// src/lib/queries.ts (添加以下内容)
import { useReadContract } from 'wagmi'
import { erc20Abi } from 'viem'

// Aave Pool 合约地址 (Sepolia测试网)
// const AAVE_POOL_ADDRESS = '0x7b5C526B7F8dfdff278b4a3e0450832b4D5F8C64'
//
// Debt Token 合约地址 (Sepolia测试网)
const DEBT_TOKEN_ADDRESSES = {
  WETH: '0xe50fA9b3c56FfB159cB0FCA61F5c9D750e8128c8' as Address,
  LINK: '0x98985758536F61C2A9354C7632c68969b3a3353b' as Address,
  DAI: '0x8Eb270e296023E9D92081512882bbE3915934c11' as Address,
  USDC: '0x8d5E1225981359E2E09A3AB8F5c353bB94bb6d78' as Address,
}

// 获取用户在Aave中的债务余额
export const useUserDebtBalance = (userAddress: `0x${string}` | undefined, assetAddress: `0x${string}`) => {
  return useReadContract({
    address: assetAddress,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: userAddress ? [userAddress] : undefined,
    query: {
      enabled: !!userAddress,
    },
  })
}

// Variable Debt ETH 余额
export const useVariableDebtEthBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, DEBT_TOKEN_ADDRESSES.WETH)
}

// Variable Debt LINK 余额
export const useVariableDebtLinkBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, DEBT_TOKEN_ADDRESSES.LINK)
}

// Variable Debt DAI 余额
export const useVariableDebtDaiBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, DEBT_TOKEN_ADDRESSES.DAI)
}

// Variable Debt USDC 余额
export const useVariableDebtUsdcBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, DEBT_TOKEN_ADDRESSES.USDC)
}
