import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Address } from 'viem'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
import { getAllowance, getErc20Balance } from '@/lib/erc20'
import { createAASmartAccount } from '@/lib/aa'
import {
  AAVE_V3_POOL_ADDRESS,
  USDC_ADDRESS,
  AAVE_AUSDC_ADDRESS,
  DAI_ADDRESS,
  LINK_ADDRESS,
  WETH_ADDRESS,
  CHAIN,
  AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS,
} from '@/config/constants'
import { AAVE_PROTOCOL_DATA_PROVIDER_ABI } from '@/contracts/abis'
import { createPublicClient, http } from 'viem'
import { discoverDataProviderFromPool } from '@/lib/aave'
import { AAVE_POOL_ABI } from '@/contracts/abis'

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
  return useQuery({
    queryKey: ['aave', 'aTokenBalance', 'LINK', addr],
    enabled: Boolean(addr),
    queryFn: async () => {
      const aTokenAddr = await getATokenAddressForAsset(LINK_ADDRESS as Address)
      return getErc20Balance(aTokenAddr, addr as Address)
    },
  })
}

export function useAaveDaiBalance(addr?: Address | null) {
  return useQuery({
    queryKey: ['aave', 'aTokenBalance', 'DAI', addr],
    enabled: Boolean(addr),
    queryFn: async () => {
      const aTokenAddr = await getATokenAddressForAsset(DAI_ADDRESS as Address)
      return getErc20Balance(aTokenAddr, addr as Address)
    },
  })
}

export function useAaveWethBalance(addr?: Address | null) {
  return useQuery({
    queryKey: ['aave', 'aTokenBalance', 'WETH', addr],
    enabled: Boolean(addr),
    queryFn: async () => {
      const aTokenAddr = await getATokenAddressForAsset(WETH_ADDRESS as Address)
      return getErc20Balance(aTokenAddr, addr as Address)
    },
  })
}

// aUSDC balance
export function useATokenBalance(addr?: Address | null) {
  /**
   * 优先使用常量中的 aUSDC 地址；若未提供，则通过 DataProvider 动态发现
   */
  return useQuery({
    queryKey: ['aave', 'aTokenBalance', 'USDC', addr],
    enabled: Boolean(addr),
    queryFn: async () => {
      try {
        const aTokenAddr = await getATokenAddressForAsset(USDC_ADDRESS as Address)
        return getErc20Balance(aTokenAddr, addr as Address)
      } catch {
        if (AAVE_AUSDC_ADDRESS && (AAVE_AUSDC_ADDRESS as string).length > 0) {
          return getErc20Balance(AAVE_AUSDC_ADDRESS as Address, addr as Address)
        }
        throw new Error('无法获取 aUSDC 地址')
      }
    },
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

// 动态读取指定底层资产的 aToken 地址
async function getATokenAddressForAsset(asset: Address): Promise<Address> {
  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  const provider = (AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS as Address) || (await discoverDataProviderFromPool())
  const [aToken] = (await publicClient.readContract({
    address: provider,
    abi: AAVE_PROTOCOL_DATA_PROVIDER_ABI,
    functionName: 'getReserveTokensAddresses',
    args: [asset],
  })) as [Address, Address, Address]
  return aToken
}

// 动态读取指定底层资产的 variable debt token 地址
async function getVariableDebtTokenAddressForAsset(asset: Address): Promise<Address> {
  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  const provider = (AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS as Address) || (await discoverDataProviderFromPool())
  const [, , variableDebtToken] = (await publicClient.readContract({
    address: provider,
    abi: AAVE_PROTOCOL_DATA_PROVIDER_ABI,
    functionName: 'getReserveTokensAddresses',
    args: [asset],
  })) as [Address, Address, Address]
  return variableDebtToken
}

// 获取用户在Aave中的 variable debt 余额（自动发现 token 地址）
export const useUserDebtBalance = (userAddress: `0x${string}` | undefined, underlyingAsset: `0x${string}`) => {
  return useQuery({
    queryKey: ['aave', 'variableDebtBalance', underlyingAsset, userAddress],
    enabled: !!userAddress && !!underlyingAsset,
    queryFn: async () => {
      const debtToken = await getVariableDebtTokenAddressForAsset(underlyingAsset as Address)
      // 直接复用 ERC20 balance 查询
      return getErc20Balance(debtToken, userAddress as Address)
    },
  })
}

// Variable Debt ETH 余额
export const useVariableDebtEthBalance = (userAddress: `0x${string}` | undefined) => {
  // 注意：ETH 债务基于 WETH 储备
  return useUserDebtBalance(userAddress, WETH_ADDRESS as Address)
}

// Variable Debt LINK 余额
export const useVariableDebtLinkBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, LINK_ADDRESS as Address)
}

// Variable Debt DAI 余额
export const useVariableDebtDaiBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, DAI_ADDRESS as Address)
}

// Variable Debt USDC 余额
export const useVariableDebtUsdcBalance = (userAddress: `0x${string}` | undefined) => {
  return useUserDebtBalance(userAddress, USDC_ADDRESS as Address)
}

/**
 * 动态获取 Aave 用户账户数据（包含健康因子）
 */
export function useAaveUserAccountData(user?: Address | null) {
  return useQuery({
    queryKey: ['aave', 'userAccountData', user],
    enabled: Boolean(user),
    queryFn: async () => {
      const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
      const result = (await publicClient.readContract({
        address: AAVE_V3_POOL_ADDRESS as Address,
        abi: AAVE_POOL_ABI,
        functionName: 'getUserAccountData',
        args: [user as Address],
      })) as [
        bigint, // totalCollateralBase
        bigint, // totalDebtBase
        bigint, // availableBorrowsBase
        bigint, // currentLiquidationThreshold
        bigint, // ltv
        bigint // healthFactor (wad 1e18)
      ]
      return {
        totalCollateralBase: result[0],
        totalDebtBase: result[1],
        availableBorrowsBase: result[2],
        currentLiquidationThreshold: result[3],
        ltv: result[4],
        healthFactor: result[5],
      }
    },
  })
}
