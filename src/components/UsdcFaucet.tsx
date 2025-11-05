import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { getUsdcBalance } from '@/lib/usdc'
import { useWriteContract } from 'wagmi'
import { AAVE_FAUCET_ADDRESS, aaveFaucetAbi } from '@/config/faucet'
import { USDC_ADDRESS } from '@/config/constants'
import type { Address } from 'viem'

/*
// 示例水龙头合约地址和 ABI（请替换为真实可用的水龙头合约）
const FAUCET_CONTRACT = '0x7c8d8e2e2e2e2e2e2e2e2e2e2e2e2e2e2e2e2e2e' // 示例
const faucetAbi = [
  {
    name: 'claim',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'to', type: 'address' }],
    outputs: [],
  },
]
*/

function formatUsdc(balance: bigint | null) {
  if (balance == null) return '--'
  return `${Number(balance) / 1e6} USDC`
}

export function UsdcFaucet({ aaAddress }: { aaAddress: Address | null }) {
  const { isConnected } = useAccount()
  const [usdc, setUsdc] = useState<bigint | null>(null)
  const [loading, setLoading] = useState(false)
  const [claiming, setClaiming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // 查询 USDC 余额
  useEffect(() => {
    if (!aaAddress) {
      setUsdc(null)
      return
    }
    setLoading(true)
    getUsdcBalance(aaAddress)
      .then(setUsdc)
      .catch(() => setUsdc(null))
      .finally(() => setLoading(false))
  }, [aaAddress, claiming])

  // 领取 USDC（Aave Faucet mint）
  const { writeContractAsync } = useWriteContract()
  async function claimUsdc() {
    if (!aaAddress) return
    setClaiming(true)
    setError(null)
    setSuccess(null)
    try {
      await writeContractAsync({
        address: AAVE_FAUCET_ADDRESS,
        abi: aaveFaucetAbi,
        functionName: 'mint',
        args: [USDC_ADDRESS, aaAddress],
      })
      // 领取成功后自动刷新余额
      const newBal = await getUsdcBalance(aaAddress)
      setUsdc(newBal)
      setSuccess('领取成功！USDC 已到账。')
    } catch (err) {
      setError('领取失败，请检查网络或稍后重试。')
    } finally {
      setClaiming(false)
    }
  }

  if (!isConnected || !aaAddress) return null

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mt-6">
      <h3 className="text-base font-semibold text-gray-800 mb-2">AA 智能账户 USDC 余额</h3>
      <div className="mb-2 text-lg font-mono">{loading ? '查询中...' : formatUsdc(usdc)}</div>
      <button
        onClick={claimUsdc}
        disabled={claiming}
        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {claiming ? '领取中...' : '一键领取 USDC 测试币'}
      </button>
      {success && <div className="text-green-600 mt-2 text-sm">{success}</div>}
      {error && <div className="text-red-600 mt-2 text-sm">{error}</div>}
      <div className="text-xs text-gray-400 mt-2">* 领取功能已接入 Aave Faucet 合约，若失败请检查网络或额度。</div>
    </div>
  )
}
