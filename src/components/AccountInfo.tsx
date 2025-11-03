import { useAccount } from 'wagmi'
import { useState, useEffect, useCallback } from 'react'
import { createAASmartAccount } from '@/lib/aa'
import type { Address } from 'viem'

export function AccountInfo() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [smartAccountAddress, setSmartAccountAddress] =
    useState<Address | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const initSmartAccount = useCallback(async () => {
    if (!eoaAddress) return

    setIsLoading(true)
    setError(null)
    try {
      const smartAccount = await createAASmartAccount(eoaAddress)
      const scaAddress = smartAccount.account?.address
      if (scaAddress) {
        setSmartAccountAddress(scaAddress)
      }
    } catch (err) {
      console.error('Failed to create smart account:', err)
      setError('Failed to initialize smart account')
    } finally {
      setIsLoading(false)
    }
  }, [eoaAddress])

  useEffect(() => {
    if (isConnected && eoaAddress) {
      initSmartAccount()
    } else {
      setSmartAccountAddress(null)
    }
  }, [eoaAddress, isConnected, initSmartAccount])

  if (!isConnected) {
    return null
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">
        Smart Account (AA)
      </h2>

      {isLoading && (
        <div className="text-gray-600">
          <div className="animate-pulse">Initializing smart account...</div>
        </div>
      )}

      {error && <div className="text-red-500 text-sm">{error}</div>}

      {smartAccountAddress && (
        <div className="space-y-3">
          <div>
            <p className="text-sm text-gray-500 mb-1">SimpleAccount Address</p>
            <p className="text-sm font-mono break-all bg-gray-50 p-3 rounded">
              {smartAccountAddress}
            </p>
          </div>
          <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded">
            <p className="font-semibold mb-1">ℹ️ Note:</p>
            <p>
              This is your counterfactual smart account address. It will be
              deployed on the first transaction. Make sure it has enough ETH for
              gas (or use a paymaster).
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
