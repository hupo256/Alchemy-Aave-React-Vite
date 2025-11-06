import React from 'react'
import {
  ALCHEMY_GAS_MANAGER_POLICY_ID,
  ENTRY_POINT_ADDRESS,
  SIMPLE_ACCOUNT_FACTORY_ADDRESS,
  USDC_ADDRESS,
  AAVE_V3_POOL_ADDRESS,
} from '@/config/constants'
import { isAssetListedInAave } from '@/lib/aave'

interface SponsorHealthCheckProps {
  scaAddress?: string
  hcMsg: string | null
  hcRunning: boolean
  setHcMsg: (msg: string | null) => void
  setHcRunning: (running: boolean) => void
  forceUnsponsored: boolean
  setForceUnsponsored: (v: boolean) => void
}

export const SponsorHealthCheck: React.FC<SponsorHealthCheckProps> = ({
  scaAddress,
  hcMsg,
  hcRunning,
  setHcMsg,
  setHcRunning,
  forceUnsponsored,
  setForceUnsponsored,
}) => {
  function runCheck() {
    setHcRunning(true)
    const lines: string[] = []
    const pass = (ok: boolean) => (ok ? '✅' : '❌')
    const hasPolicy = Boolean(ALCHEMY_GAS_MANAGER_POLICY_ID)
    lines.push(
      `${pass(hasPolicy)} 已配置 Policy ID：${
        hasPolicy ? '是' : '否（请在 .env 设置 VITE_ALCHEMY_GAS_MANAGER_POLICY_ID）'
      }`
    )
    const hasAA = Boolean(scaAddress)
    lines.push(`${pass(hasAA)} 已获取 AA 地址：${hasAA ? scaAddress : '未连接/未就绪'}`)
    lines.push('— 建议将以下地址加入策略：')
    lines.push(`  • EntryPoint v0.6：${ENTRY_POINT_ADDRESS}`)
    lines.push(`  • SimpleAccountFactory（如需部署）：${SIMPLE_ACCOUNT_FACTORY_ADDRESS}`)
    lines.push(`  • USDC（Aave 上架）：${USDC_ADDRESS}`)
    lines.push(`  • Aave V3 Pool：${AAVE_V3_POOL_ADDRESS}`)
    lines.push('— 建议允许方法选择器：')
    lines.push('  • approve(address,uint256)：0x095ea7b3')
    lines.push('  • supply(address,uint256,address,uint16)：0x617ba037')
    ;(async () => {
      try {
        const listed = await isAssetListedInAave(USDC_ADDRESS as `0x${string}`)
        lines.push(`${pass(listed)} Aave 资产已上架（USDC 是否在 reservesList 中）`)
      } catch {
        lines.push('❓ 无法从链上读取 reservesList（RPC/网络问题）')
      } finally {
        setHcMsg(lines.join('\n'))
        setHcRunning(false)
      }
    })()
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="text-blue-800 font-semibold">赞助健康检查</div>
        <button
          onClick={runCheck}
          className="px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
          disabled={hcRunning}
        >
          {hcRunning ? '检查中…' : '运行检查'}
        </button>
      </div>
      {hcMsg && (
        <pre className="mt-2 text-xs whitespace-pre-wrap text-blue-900 bg-white/50 p-2 rounded border border-blue-100">
          {hcMsg}
        </pre>
      )}
      <div className="mt-2 flex items-center gap-2 text-xs text-blue-900">
        <input
          id="forceUnsponsored"
          type="checkbox"
          checked={forceUnsponsored}
          onChange={(e) => setForceUnsponsored(e.target.checked)}
        />
        <label htmlFor="forceUnsponsored" className="cursor-pointer">
          强制自付 gas（忽略赞助策略，用于排查赞助失败）
        </label>
      </div>
    </div>
  )
}
