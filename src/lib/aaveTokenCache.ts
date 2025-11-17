/**
 * Aave Token Address Cache
 * 缓存 aToken 和 debt token 地址，避免重复调用导致 429 错误
 */

import type { Address } from 'viem'
import { createPublicClient, http } from 'viem'
import { CHAIN, AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS } from '@/config/constants'
import { AAVE_PROTOCOL_DATA_PROVIDER_ABI } from '@/contracts/abis'
import { discoverDataProviderFromPool } from '@/lib/aave'

// 内存缓存
const tokenAddressCache = new Map<
  string,
  {
    aToken: Address
    stableDebtToken: Address
    variableDebtToken: Address
  }
>()

// 清除缓存
export function clearTokenAddressCache() {
  tokenAddressCache.clear()
}

// 获取所有 token 地址（一次调用返回 3 个地址）
export async function getReserveTokenAddresses(
  asset: Address,
  useCache = true
): Promise<{
  aToken: Address
  stableDebtToken: Address
  variableDebtToken: Address
}> {
  const cacheKey = asset.toLowerCase()

  // 检查缓存
  if (useCache && tokenAddressCache.has(cacheKey)) {
    return tokenAddressCache.get(cacheKey)!
  }

  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  const provider = (AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS as Address) || (await discoverDataProviderFromPool())

  const [aToken, stableDebtToken, variableDebtToken] = (await publicClient.readContract({
    address: provider,
    abi: AAVE_PROTOCOL_DATA_PROVIDER_ABI,
    functionName: 'getReserveTokensAddresses',
    args: [asset],
  })) as [Address, Address, Address]

  const result = { aToken, stableDebtToken, variableDebtToken }

  // 存入缓存
  if (useCache) {
    tokenAddressCache.set(cacheKey, result)
  }

  return result
}

// 获取 aToken 地址（使用缓存）
export async function getATokenAddress(asset: Address): Promise<Address> {
  const tokens = await getReserveTokenAddresses(asset)
  return tokens.aToken
}

// 获取 variable debt token 地址（使用缓存）
export async function getVariableDebtTokenAddress(asset: Address): Promise<Address> {
  const tokens = await getReserveTokenAddresses(asset)
  return tokens.variableDebtToken
}
