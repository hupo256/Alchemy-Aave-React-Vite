import { useAccount } from 'wagmi'
import { useState, useEffect, useCallback } from 'react'
import { createAASmartAccount, isGasSponsoredEnabled } from '@/lib/aa'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
import type { Address } from 'viem'

function formatEth(balance: bigint | null) {
  if (balance == null) return '--'
  return `${Number(balance) / 1e18} ETH`
}

function formatUsdc(balance: bigint | null) {
  if (balance == null) return '--'
  return `${Number(balance) / 1e6} USDC`
}

export function AccountInfo() {
  const { address: eoaAddress, isConnected, connector } = useAccount()
  const [smartAccountAddress, setSmartAccountAddress] = useState<Address | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [eoaBalance, setEoaBalance] = useState<bigint | null>(null)
  const [aaBalance, setAaBalance] = useState<bigint | null>(null)
  const [aaUsdc, setAaUsdc] = useState<bigint | null>(null)

  // 查询 EOA 余额
  useEffect(() => {
    if (!eoaAddress) {
      setEoaBalance(null)
      return
    }
    getBalance(eoaAddress)
      .then(setEoaBalance)
      .catch(() => setEoaBalance(null))
  }, [eoaAddress])

  // 查询 AA 余额
  useEffect(() => {
    if (!smartAccountAddress) {
      setAaBalance(null)
      return
    }
    getBalance(smartAccountAddress)
      .then(setAaBalance)
      .catch(() => setAaBalance(null))
  }, [smartAccountAddress])

  // 查询 AA USDC 余额
  useEffect(() => {
    if (!smartAccountAddress) {
      setAaUsdc(null)
      return
    }
    getUsdcBalance(smartAccountAddress)
      .then(setAaUsdc)
      .catch(() => setAaUsdc(null))
  }, [smartAccountAddress])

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
    <>
      <div className="bg-white rounded-xl shadow-lg p-8 flex flex-col md:flex-row gap-8 items-start md:items-center">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            钱包信息
          </h2>
          <div className="mb-4">
            <div className="text-xs text-gray-500 mb-1">EOA 地址: 连接方式：{connector?.name || '未知'}</div>
            <div className="text-xs font-mono break-all bg-gray-50 p-3 rounded border border-gray-100">
              {eoaAddress}
            </div>
            <div className="flex items-center mt-4 gap-3">
              <div className="text-xs text-gray-500">EOA 余额: {formatEth(eoaBalance)}</div>
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">AA 智能账户地址</div>
            {isLoading && <div className="text-gray-600 animate-pulse">正在初始化智能账户...</div>}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-xs">{error}</div>
            )}
            {smartAccountAddress && (
              <div>
                <div className="text-xs font-mono break-all bg-blue-50 p-3 rounded border border-blue-100">
                  {smartAccountAddress}
                </div>
                <div className="text-xs text-gray-400 mt-1">类型：SimpleAccount（智能合约钱包）</div>
                <div className="flex items-center mt-2 gap-3">
                  <div className="text-xs text-gray-500">AA 余额： {formatEth(aaBalance)}</div>
                </div>
                <div className="flex items-center mt-2 gap-3">
                  <div className="text-xs text-gray-500">AA USDC 余额：{formatUsdc(aaUsdc)}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-6 text-xs text-gray-700 border border-blue-100">
          <div className="font-semibold mb-2 text-blue-700">账户说明</div>
          <div className="mb-2">
            <span
              className={
                'inline-block text-[11px] px-2 py-1 rounded-full mr-2 ' +
                (isGasSponsoredEnabled() ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700')
              }
            >
              赞助状态：{isGasSponsoredEnabled() ? '已启用（Alchemy Gas Manager）' : '未启用'}
            </span>
          </div>
          <ul className="list-disc list-inside space-y-1">
            <li>EOA（外部拥有账户）是你钱包的原生地址，由私钥控制。</li>
            <li>AA（Account Abstraction）智能账户是基于 EOA 派生的合约钱包，支持更灵活的操作。</li>
            <li>AA 地址为预部署（counterfactual），首次发起交易时才会真正部署。</li>
            <li>发起交易前请确保 AA 账户有足够 ETH 支付 gas，或配置 paymaster。</li>
          </ul>
        </div>
      </div>
      {/* <UsdcFaucet aaAddress={smartAccountAddress} /> */}
    </>
  )
}
