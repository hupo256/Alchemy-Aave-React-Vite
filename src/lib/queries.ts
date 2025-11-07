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
  allowance: (token?: Address | null, owner?: Address | null, spender?: Address | null) =>
    ['allowance', token, owner, spender] as const,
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
    refetchInterval: 10_000,
  })
}

export function useUsdcBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.erc20(USDC_ADDRESS as Address, addr),
    enabled: Boolean(addr),
    queryFn: () => getUsdcBalance(addr as Address),
    refetchInterval: 10_000,
  })
}

export function useDaiBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.erc20(DAI_ADDRESS as Address, addr),
    enabled: Boolean(addr),
    queryFn: () => getBalance(addr as Address, DAI_ADDRESS as Address),
    refetchInterval: 10_000,
  })
}

export function useLinkBalance(addr?: Address | null) {
  return useQuery({
    queryKey: qk.erc20(LINK_ADDRESS as Address, addr),
    enabled: Boolean(addr),
    queryFn: () => getBalance(addr as Address, LINK_ADDRESS as Address),
    refetchInterval: 10_000,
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

export function useATokenBalance(addr?: Address | null) {
  const aToken = (AAVE_AUSDC_ADDRESS || '') as Address
  return useQuery({
    queryKey: qk.erc20(aToken, addr),
    enabled: Boolean(addr && AAVE_AUSDC_ADDRESS),
    queryFn: () => getErc20Balance(aToken, addr as Address),
    refetchInterval: 10_000,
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
