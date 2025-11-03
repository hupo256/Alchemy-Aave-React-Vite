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
      const errorMessage = err instanceof Error ? err.message : String(err)
      setError(`初始化智能账户失败：${errorMessage}`)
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
          <div className="animate-pulse">正在初始化智能账户...</div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-sm font-semibold">错误：</p>
          <p className="text-red-700 text-sm mt-1 break-words">{error}</p>
          <div className="mt-3 text-xs text-red-600">
            <p className="font-semibold mb-1">可能的原因：</p>
            <ul className="list-disc list-inside space-y-1">
              <li>检查 .env 文件中的 VITE_ALCHEMY_API_KEY 是否正确</li>
              <li>确保 API key 有访问 Sepolia 网络的权限</li>
              <li>查看浏览器控制台获取详细错误信息</li>
            </ul>
          </div>
        </div>
      )}

      {smartAccountAddress && (
        <div className="space-y-3">
          <div>
            <p className="text-sm text-gray-500 mb-1">SimpleAccount 地址</p>
            <p className="text-sm font-mono break-all bg-gray-50 p-3 rounded">
              {smartAccountAddress}
            </p>
          </div>
          <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded">
            <p className="font-semibold mb-1">ℹ️ 注意：</p>
            <p>
              这是你的反事实智能账户地址。它将在首次交易时部署。确保它有足够的
              ETH 支付 gas 费用（或使用 paymaster）。
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
