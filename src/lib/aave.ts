import { encodeFunctionData, type Address, createPublicClient, http } from 'viem'
import { ERC20_ABI, AAVE_POOL_ABI } from '@/contracts/abis'
import { AAVE_V3_POOL_ADDRESS, CHAIN } from '@/config/constants'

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
