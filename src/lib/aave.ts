import { encodeFunctionData, type Address, createPublicClient, http } from 'viem'
import {
  ERC20_ABI,
  AAVE_POOL_ABI,
  AAVE_PROTOCOL_DATA_PROVIDER_ABI,
  AAVE_ADDRESSES_PROVIDER_ABI,
} from '@/contracts/abis'
import { AAVE_V3_POOL_ADDRESS, CHAIN, AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS } from '@/config/constants'
import { getTokenDecimals, getTokenSymbol, getTotalSupply } from '@/lib/erc20'

/**
 * Create approve transaction data
 */
export function createApproveCall(
  tokenAddress: Address,
  spenderAddress: Address,
  amount: bigint
): { to: Address; data: `0x${string}`; value: bigint } {
  const data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [spenderAddress, amount],
  })

  return {
    to: tokenAddress,
    data,
    value: 0n,
  }
}

/**
 * Create Aave deposit (supply) transaction data
 */
export function createAaveDepositCall(
  tokenAddress: Address,
  amount: bigint,
  onBehalfOf: Address
): { to: Address; data: `0x${string}`; value: bigint } {
  const data = encodeFunctionData({
    abi: AAVE_POOL_ABI,
    functionName: 'supply',
    args: [tokenAddress, amount, onBehalfOf, 0], // referralCode = 0
  })

  return {
    to: AAVE_V3_POOL_ADDRESS,
    data,
    value: 0n,
  }
}

/**
 * Create Aave withdraw transaction data
 */
export function createAaveWithdrawCall(
  tokenAddress: Address,
  amount: bigint,
  to: Address
): { to: Address; data: `0x${string}`; value: bigint } {
  const data = encodeFunctionData({
    abi: AAVE_POOL_ABI,
    functionName: 'withdraw',
    args: [tokenAddress, amount, to],
  })
  return {
    to: AAVE_V3_POOL_ADDRESS,
    data,
    value: 0n,
  }
}

/**
 * Create a supertransaction: approve + deposit in one UserOperation
 */
export function createAaveDepositSupertransaction(
  tokenAddress: Address,
  amount: bigint,
  smartAccountAddress: Address
): Array<{ to: Address; data: `0x${string}`; value: bigint }> {
  // Step 1: Approve Aave Pool to spend tokens
  const approveCall = createApproveCall(tokenAddress, AAVE_V3_POOL_ADDRESS, amount)

  // Step 2: Deposit tokens to Aave
  const depositCall = createAaveDepositCall(tokenAddress, amount, smartAccountAddress)

  return [approveCall, depositCall]
}

/**
 * Diagnostics: check whether an asset is listed in the Aave Pool reserves.
 */
export async function isAssetListedInAave(asset: Address): Promise<boolean> {
  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  try {
    const reserves = (await publicClient.readContract({
      address: AAVE_V3_POOL_ADDRESS,
      abi: AAVE_POOL_ABI,
      functionName: 'getReservesList',
      args: [],
    })) as Address[]
    return reserves.map((a) => a.toLowerCase()).includes(asset.toLowerCase() as Address)
  } catch {
    return false
  }
}

/**
 * Diagnostics: try simulating a supply call to capture a revert reason (if any).
 */
export async function diagnoseSupply(
  asset: Address,
  amount: bigint,
  onBehalfOf: Address
): Promise<{ ok: boolean; message: string }> {
  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  try {
    await publicClient.simulateContract({
      address: AAVE_V3_POOL_ADDRESS,
      abi: AAVE_POOL_ABI,
      functionName: 'supply',
      args: [asset, amount, onBehalfOf, 0],
      account: onBehalfOf,
    })
    return { ok: true, message: 'simulation ok' }
  } catch (e) {
    const msg = typeof e === 'object' && e && 'message' in e ? String((e as { message?: string }).message) : String(e)
    return { ok: false, message: msg }
  }
}

export type ReserveCapInfo = {
  asset: Address
  symbol?: string
  decimals?: number
  aToken?: Address
  totalSupply?: bigint // in base units
  supplyCap?: bigint // in base units (decimals-adjusted if provider returns whole tokens)
}

/**
 * Fetch reserves and annotate with aToken & supply cap when DataProvider is configured.
 */
export async function fetchReservesWithCaps(providerOverride?: Address): Promise<ReserveCapInfo[]> {
  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  const reserves = (await publicClient.readContract({
    address: AAVE_V3_POOL_ADDRESS,
    abi: AAVE_POOL_ABI,
    functionName: 'getReservesList',
    args: [],
  })) as Address[]

  const provider = (providerOverride || (AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS as Address | '')) as Address | ''
  const hasProvider = provider && provider !== ('' as unknown as Address)

  const out: ReserveCapInfo[] = []
  for (const asset of reserves) {
    const info: ReserveCapInfo = { asset }
    try {
      const [dec, sym] = await Promise.all([getTokenDecimals(asset), getTokenSymbol(asset)])
      info.decimals = dec
      info.symbol = sym
      if (hasProvider) {
        const [tokens, caps] = await Promise.all([
          publicClient.readContract({
            address: provider as Address,
            abi: AAVE_PROTOCOL_DATA_PROVIDER_ABI,
            functionName: 'getReserveTokensAddresses',
            args: [asset],
          }) as Promise<[Address, Address, Address]>,
          publicClient.readContract({
            address: provider as Address,
            abi: AAVE_PROTOCOL_DATA_PROVIDER_ABI,
            functionName: 'getReserveCaps',
            args: [asset],
          }) as Promise<[bigint, bigint]>,
        ])
        const aToken = tokens[0]
        info.aToken = aToken
        // caps[1] is supplyCap in whole tokens; scale by decimals to compare with totalSupply
        const supplyCapWhole = caps[1]
        if (supplyCapWhole && dec != null) {
          const scale = BigInt(10) ** BigInt(dec)
          info.supplyCap = supplyCapWhole * scale
        }
        try {
          info.totalSupply = await getTotalSupply(aToken)
        } catch {
          // ignore
        }
      }
    } catch {
      // continue with partial info
    }
    out.push(info)
  }
  return out
}

/**
 * Discover Data Provider: Pool.ADDRESSES_PROVIDER() -> AddressesProvider.getPoolDataProvider()
 */
export async function discoverDataProviderFromPool(): Promise<Address> {
  const publicClient = createPublicClient({ chain: CHAIN, transport: http() })
  const providerAddr = (await publicClient.readContract({
    address: AAVE_V3_POOL_ADDRESS,
    abi: AAVE_POOL_ABI,
    functionName: 'ADDRESSES_PROVIDER',
    args: [],
  })) as Address
  const dataProvider = (await publicClient.readContract({
    address: providerAddr,
    abi: AAVE_ADDRESSES_PROVIDER_ABI,
    functionName: 'getPoolDataProvider',
    args: [],
  })) as Address
  return dataProvider
}
