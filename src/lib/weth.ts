import { encodeFunctionData, type Address } from 'viem'
import { WETH_ABI } from '@/contracts/abis'

/**
 * Build a WETH deposit() call. Value must be set to the ETH amount in wei.
 */
export function buildWethDepositCall(
  wethAddress: Address,
  amountWei: bigint
): { to: Address; data: `0x${string}`; value: bigint } {
  const data = encodeFunctionData({ abi: WETH_ABI, functionName: 'deposit', args: [] })
  return { to: wethAddress, data, value: amountWei }
}
