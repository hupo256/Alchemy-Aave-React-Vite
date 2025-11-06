import React from 'react'
import { ReserveCapInfo } from '@/lib/aave'

interface AaveReservesListProps {
  reserves: ReserveCapInfo[] | null
  loadingReserves: boolean
  dataProviderAddr: string
  setDataProviderAddr: (v: string) => void
  discoveringProvider: boolean
  autoDiscoverProvider: () => void
  refreshReserves: () => void
}

export const AaveReservesList: React.FC<AaveReservesListProps> = ({
  reserves,
  loadingReserves,
  dataProviderAddr,
  setDataProviderAddr,
  discoveringProvider,
  autoDiscoverProvider,
  refreshReserves,
}) => {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="text-gray-800 font-semibold">Aave 资产清单（含 Supply Cap 状态）</div>
        <div className="flex items-center gap-2">
          <input
            value={dataProviderAddr}
            onChange={(e) => setDataProviderAddr(e.target.value.trim())}
            placeholder="Protocol Data Provider 地址（可留空自动发现）"
            className="w-[360px] px-3 py-1.5 border rounded"
          />
          <button
            onClick={autoDiscoverProvider}
            disabled={discoveringProvider}
            className="px-3 py-1.5 bg-white border rounded hover:bg-gray-50 disabled:bg-gray-200"
          >
            {discoveringProvider ? '发现中…' : '自动发现'}
          </button>
          <button
            onClick={refreshReserves}
            disabled={loadingReserves}
            className="px-3 py-1.5 bg-gray-800 text-white rounded disabled:bg-gray-400"
          >
            {loadingReserves ? '加载中…' : '刷新清单'}
          </button>
        </div>
      </div>
      {reserves && (
        <div className="mt-3 grid md:grid-cols-2 gap-2">
          {reserves.map((r) => {
            const sym = r.symbol ?? 'UNKNOWN'
            const cap = r.supplyCap
            const cur = r.totalSupply
            const haveCap = cap != null && cap > 0n
            const ratio = haveCap && cur != null ? Number(cur) / Number(cap) : null
            const status = haveCap && cur != null ? (cur >= cap ? '已满' : '可供给') : '未知'
            const pillCls =
              status === '已满'
                ? 'bg-red-100 text-red-800'
                : status === '可供给'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-200 text-gray-700'
            return (
              <div key={r.asset} className="rounded border border-gray-200 p-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="font-mono truncate">
                    {sym} — {r.asset}
                  </div>
                  <span className={`px-1.5 py-0.5 rounded ${pillCls}`}>{status}</span>
                </div>
                <div className="mt-1 text-[11px] text-gray-600 grid grid-cols-2 gap-1">
                  <div>decimals: {r.decimals ?? '-'}</div>
                  <div>
                    aToken: <span className="font-mono truncate">{r.aToken ?? '-'}</span>
                  </div>
                  <div>
                    当前供应（aToken totalSupply）：{' '}
                    <span className="font-mono">{cur != null && r.decimals != null ? r.curDisplay : '--'}</span>
                  </div>
                  <div>
                    Supply Cap：{' '}
                    <span className="font-mono">{cap != null && r.decimals != null ? r.capDisplay : '--'}</span>
                  </div>
                  {ratio != null && haveCap && <div className="col-span-2">占比：{(ratio * 100).toFixed(2)}%</div>}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {!reserves && (
        <div className="mt-2 text-[11px] text-gray-600">
          点击“刷新清单”列出当前市场的上架资产。若未在 .env 配置
          VITE_AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS，可点击“自动发现”获取 Provider；否则将无法精确读取 Supply
          Cap，仅显示基础信息。
        </div>
      )}
    </div>
  )
}
