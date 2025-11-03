/**
 * Example script to test SimpleAccount creation and Aave deposit
 *
 * Usage:
 * 1. Set VITE_OWNER_PRIVATE_KEY in .env file
 * 2. Run: npm run dev (in browser console)
 *
 * Note: This is for demonstration purposes only
 */

import { parseUnits } from 'viem'
import {
  createAASmartAccount,
  sendUserOperation,
  waitForUserOperation,
} from './lib/aa'
import { createAaveDepositSupertransaction } from './lib/aave'
import { USDC_ADDRESS } from './config/constants'

async function main() {
  // This would typically come from wallet connection
  const ownerPrivateKey = import.meta.env
    .VITE_OWNER_PRIVATE_KEY as `0x${string}`

  if (!ownerPrivateKey) {
    throw new Error('VITE_OWNER_PRIVATE_KEY not set in .env')
  }

  console.log('Creating smart account...')
  const smartAccount = await createAASmartAccount(
    '0x0000000000000000000000000000000000000000', // placeholder
    ownerPrivateKey
  )

  const smartAccountAddress = smartAccount.account?.address
  if (!smartAccountAddress) {
    throw new Error('Failed to get smart account address')
  }

  console.log('Smart Account Address:', smartAccountAddress)

  // Amount to deposit (e.g., 10 USDC)
  const amount = parseUnits('10', 6)

  console.log('Creating Aave deposit supertransaction...')
  const calls = createAaveDepositSupertransaction(
    USDC_ADDRESS,
    amount,
    smartAccountAddress
  )

  console.log('Sending user operation...')
  const userOpHash = await sendUserOperation(smartAccount, calls)
  console.log('UserOp Hash:', userOpHash)

  console.log('Waiting for transaction...')
  const txHash = await waitForUserOperation(smartAccount, userOpHash)
  console.log('Transaction Hash:', txHash)
  console.log(`View on Etherscan: https://sepolia.etherscan.io/tx/${txHash}`)
}

// Only run if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error)
}

export { main }
