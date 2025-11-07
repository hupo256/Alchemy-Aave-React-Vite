import { useState } from 'react'
import type { Address } from 'viem'
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS } from '@/config/constants'
// 你需要根据实际项目实现 sendTransaction 和 erc20Transfer
// 这里只是接口示例

export function EOAToAAAssetTransfer({
  eoaAddress,
  aaAddress,
  eoaEth,
  eoaUsdc,
  eoaDai,
  eoaLink,
}: {
  eoaAddress: Address
  aaAddress: Address
  eoaEth?: bigint | null
  eoaUsdc?: bigint | null
  eoaDai?: bigint | null
  eoaLink?: bigint | null
}) {
  const [asset, setAsset] = useState<'ETH' | 'USDC' | 'DAI' | 'LINK'>('ETH')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  // 资产余额
  const balances = {
    ETH: eoaEth ?? 0n,
    USDC: eoaUsdc ?? 0n,
    DAI: eoaDai ?? 0n,
    LINK: eoaLink ?? 0n,
  }
  const decimals = {
    ETH: 18,
    USDC: 6,
    DAI: 18,
    LINK: 18,
  }
  const tokenAddress = {
    USDC: USDC_ADDRESS,
    DAI: DAI_ADDRESS,
    LINK: LINK_ADDRESS,
  }

  async function handleTransfer() {
    setLoading(true)
    setMsg(null)
    try {
      const amt = BigInt(Math.floor(Number(amount) * 10 ** decimals[asset]))
      if (amt <= 0n) throw new Error('请输入有效金额')
      if (amt > balances[asset]) throw new Error('余额不足')
      if (!eoaAddress || !aaAddress) throw new Error('地址无效')
      // TODO: 实现实际转账逻辑
      // if (asset === 'ETH') {
      //   await sendTransaction({ from: eoaAddress, to: aaAddress, value: amt })
      // } else {
      //   await erc20Transfer({ from: eoaAddress, to: aaAddress, token: tokenAddress[asset], amount: amt })
      // }
      setMsg('模拟：已发起转账（请补充实际链上逻辑）')
      setAmount('')
    } catch (e: any) {
      setMsg(e.message || '转账失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-4 p-4 border rounded-xl bg-gray-50">
      <div className="font-semibold text-gray-700 mb-2">EOA 资产一键转到 AA</div>
      <div className="flex gap-2 mb-2">
        <select className="px-2 py-1 border rounded" value={asset} onChange={(e) => setAsset(e.target.value as any)}>
          <option value="ETH">ETH</option>
          <option value="USDC">USDC</option>
          <option value="DAI">DAI</option>
          <option value="LINK">LINK</option>
        </select>
        <input
          className="px-2 py-1 border rounded w-32"
          type="number"
          min="0"
          step={decimals[asset] === 6 ? '0.01' : '0.0001'}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`最大: ${Number(balances[asset]) / 10 ** decimals[asset]}`}
          disabled={loading}
        />
        <button
          className="px-4 py-1 bg-blue-600 text-white rounded disabled:bg-gray-300"
          onClick={handleTransfer}
          disabled={loading || !amount}
        >
          {loading ? '转账中...' : '转到 AA'}
        </button>
      </div>
      <div className="text-xs text-gray-500 mb-1">
        当前余额：{Number(balances[asset]) / 10 ** decimals[asset]} {asset}
      </div>
      {msg && <div className="text-sm text-blue-700 mt-2">{msg}</div>}
    </div>
  )
}
