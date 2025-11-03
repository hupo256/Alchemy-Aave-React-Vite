import { useAccount } from 'wagmi'
import { useState } from 'react'
import { parseUnits, type Hash } from 'viem'
import {
  createAASmartAccount,
  sendUserOperation,
  waitForUserOperation,
} from '@/lib/aa'
import { createAaveDepositSupertransaction } from '@/lib/aave'
import { USDC_ADDRESS } from '@/config/constants'

export function AaveDeposit() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isDepositing, setIsDepositing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleDeposit() {
    if (!eoaAddress || !amount) return

    setIsDepositing(true)
    setError(null)
    setTxHash(null)

    try {
      // Step 1: Create smart account
      const smartAccount = await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address

      if (!smartAccountAddress) {
        throw new Error('Failed to get smart account address')
      }

      // Step 2: Parse amount (USDC has 6 decimals)
      const amountInWei = parseUnits(amount, 6)

      // Step 3: Create supertransaction (approve + deposit)
      const calls = createAaveDepositSupertransaction(
        USDC_ADDRESS,
        amountInWei,
        smartAccountAddress
      )

      // Step 4: Send user operation
      console.log('Sending user operation...')
      const userOpHash = await sendUserOperation(smartAccount, calls)
      console.log('UserOp hash:', userOpHash)

      // Step 5: Wait for transaction
      console.log('Waiting for transaction...')
      const txHash = await waitForUserOperation(smartAccount, userOpHash)
      console.log('Transaction hash:', txHash)

      setTxHash(txHash)
      setAmount('')
    } catch (err) {
      console.error('Deposit failed:', err)
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to deposit'
      setError(errorMessage)
    } finally {
      setIsDepositing(false)
    }
  }

  if (!isConnected) {
    return null
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">
        Aave V3 Deposit (Supertransaction)
      </h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount (USDC)
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            step="0.01"
            min="0"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isDepositing}
          />
        </div>

        <button
          onClick={handleDeposit}
          disabled={isDepositing || !amount || parseFloat(amount) <= 0}
          className="w-full px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
        >
          {isDepositing ? 'Processing...' : 'Deposit to Aave (1 Transaction)'}
        </button>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 text-sm font-semibold">Error:</p>
            <p className="text-red-700 text-sm mt-1">{error}</p>
          </div>
        )}

        {txHash && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 text-sm font-semibold mb-2">
              ✅ Deposit Successful!
            </p>
            <p className="text-xs text-gray-600 mb-1">Transaction Hash:</p>
            <a
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-mono break-all text-blue-600 hover:text-blue-800 underline"
            >
              {txHash}
            </a>
          </div>
        )}

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
          <p className="font-semibold text-yellow-800 mb-2">📝 How it works:</p>
          <ol className="list-decimal list-inside space-y-1 text-yellow-700">
            <li>Approve Aave Pool to spend USDC</li>
            <li>Deposit USDC to Aave V3 Pool</li>
            <li>Both actions bundled in a single UserOperation</li>
          </ol>
          <p className="mt-2 text-xs text-yellow-600">
            Make sure your smart account has USDC tokens on Sepolia testnet!
          </p>
        </div>
      </div>
    </div>
  )
}
