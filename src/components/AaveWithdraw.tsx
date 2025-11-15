import { useAccount } from 'wagmi'
import { useState, useMemo } from 'react'
import type { Address } from 'viem'
import { formatUnits, parseUnits } from 'viem'
import { createAASmartAccount, sendUserOperation, waitForUserOperation } from '@/lib/aa'
import { createAaveWithdrawCall } from '@/lib/aave'
import { useAaAddress, useAaveLinkBalance, useAaveDaiBalance, useAaveWethBalance, useATokenBalance } from '@/lib/queries'
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS } from '@/config/constants'

export function AaveWithdraw() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)

  // aToken 余额（用于"可提余额"和校验）
  const { data: aLinkBalance, refetch: refetchALink } = useAaveLinkBalance(scaAddress)
  const { data: aDaiBalance, refetch: refetchADai } = useAaveDaiBalance(scaAddress)
  const { data: aWethBalance, refetch: refetchAWeth } = useAaveWethBalance(scaAddress)
  const { data: aUsdcBalance, refetch: refetchAUsdc } = useATokenBalance(scaAddress)

  // 表单状态
  const [withdrawing, setWithdrawing] = useState(false)
  const [withdrawAsset, setWithdrawAsset] = useState<'USDC' | 'DAI' | 'LINK' | 'WETH'>('USDC')
  const [withdrawAmount, setWithdrawAmount] = useState<string>('')

  // 执行日志状态
  type LogEntry = { timestamp: Date; message: string; type: 'info' | 'success' | 'error' }
  const [logs, setLogs] = useState<LogEntry[]>([])

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs((prev) => [...prev, { timestamp: new Date(), message, type }])
  }

  const clearLogs = () => setLogs([])

  // 手动刷新余额
  const toRefreshBalance = async () => {
    await Promise.all([refetchAUsdc(), refetchADai(), refetchALink(), refetchAWeth()])
  }

  // 数据驱动的资产配置
  const assetMeta = useMemo(
    () => [
      { id: 'USDC' as const, label: 'USDC', address: USDC_ADDRESS as Address, decimals: 6, balance: aUsdcBalance ?? 0n },
      { id: 'DAI' as const, label: 'DAI', address: DAI_ADDRESS as Address, decimals: 18, balance: aDaiBalance ?? 0n },
      { id: 'LINK' as const, label: 'LINK', address: LINK_ADDRESS as Address, decimals: 18, balance: aLinkBalance ?? 0n },
      { id: 'WETH' as const, label: 'WETH', address: WETH_ADDRESS as Address, decimals: 18, balance: aWethBalance ?? 0n },
    ],
    [aUsdcBalance, aDaiBalance, aLinkBalance, aWethBalance]
  )
  const selectedAsset = useMemo(() => assetMeta.find((a) => a.id === withdrawAsset)!, [assetMeta, withdrawAsset])

  const formattedSelectedATokenBalance = useMemo(() => {
    const dec = selectedAsset.decimals
    try {
      return parseFloat(formatUnits(selectedAsset.balance, dec)).toFixed(dec === 6 ? 2 : 4)
    } catch {
      return '0'
    }
  }, [selectedAsset])

  async function handleWithdraw() {
    if (!isConnected || !eoaAddress || !scaAddress) return
    if (!withdrawAmount || Number(withdrawAmount) <= 0) return

    setWithdrawing(true)
    clearLogs()
    console.log('🚀 开始提现流程...')
    addLog('🚀 开始提现流程...', 'info')

    try {
      // Step 1: 解析参数
      const asset = selectedAsset.address
      const decimals = selectedAsset.decimals
      const amount = parseUnits(withdrawAmount as `${number}`, decimals)
      console.log(`📝 Step 1: 解析参数`)
      addLog(`📝 Step 1: 解析参数`, 'info')
      console.log(`  - 资产: ${withdrawAsset} (${asset})`)
      addLog(`  资产: ${withdrawAsset}`, 'info')
      console.log(`  - 金额: ${withdrawAmount} ${withdrawAsset} (${amount.toString()} wei)`)
      addLog(`  金额: ${withdrawAmount} ${withdrawAsset}`, 'info')
      console.log(`  - 目标地址: ${scaAddress}`)
      addLog(`  目标地址: ${scaAddress.slice(0, 6)}...${scaAddress.slice(-4)}`, 'info')

      // Step 2: 创建智能账户客户端
      console.log(`🔑 Step 2: 创建智能账户客户端...`)
      addLog(`🔑 Step 2: 创建智能账户客户端...`, 'info')
      const client = await createAASmartAccount(eoaAddress as Address)
      console.log(`  ✅ 智能账户地址: ${client.account?.address}`)
      addLog(`  ✅ 智能账户: ${client.account?.address?.slice(0, 6)}...${client.account?.address?.slice(-4)}`, 'success')

      // Step 3: 构建提现调用
      console.log(`🔨 Step 3: 构建 Aave withdraw 调用...`)
      addLog(`🔨 Step 3: 构建 Aave withdraw 调用...`, 'info')
      const call = createAaveWithdrawCall(asset as Address, amount, scaAddress as Address)
      console.log(`  - 目标合约: ${call.to}`)
      addLog(`  目标合约: ${call.to.slice(0, 6)}...${call.to.slice(-4)}`, 'info')
      console.log(`  - 调用数据长度: ${call.data.length} bytes`)
      addLog(`  数据长度: ${call.data.length} bytes`, 'info')

      // Step 4: 发送 UserOperation
      console.log(`📤 Step 4: 发送 UserOperation...`)
      addLog(`📤 Step 4: 发送 UserOperation...`, 'info')
      const uoHash = await sendUserOperation(client, [call])
      console.log(`  ✅ UserOperation Hash: ${uoHash}`)
      addLog(`  ✅ UO Hash: ${uoHash.slice(0, 10)}...${uoHash.slice(-8)}`, 'success')

      // Step 5: 等待交易确认
      console.log(`⏳ Step 5: 等待交易确认...`)
      addLog(`⏳ Step 5: 等待交易确认...`, 'info')
      const txHash = await waitForUserOperation(client, uoHash)
      console.log(`  ✅ 交易成功! TxHash: ${txHash}`)
      addLog(`  ✅ 交易成功! Hash: ${txHash.slice(0, 10)}...${txHash.slice(-8)}`, 'success')

      setWithdrawAmount('')
      console.log('✨ 提现完成!')
      addLog('✨ 提现完成!', 'success')

      // 刷新余额
      await toRefreshBalance()
    } catch (e) {
      console.error('❌ 提现失败:', e)
      const errorMsg = e instanceof Error ? e.message : String(e)
      addLog(`❌ 提现失败: ${errorMsg}`, 'error')
      alert(`Withdraw 失败: ${errorMsg}`)
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-blue-500 rounded-full flex items-center justify-center text-2xl">
          ↩️
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">从 Aave 提现到智能账户</h2>
          <p className="text-sm text-gray-500">调用 Aave Pool 的 withdraw(asset, amount, to)</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="">
          <label className="block text-xs text-gray-500 mb-1">资产</label>
          <select
            className="w-48 border rounded-md px-3 py-2"
            value={withdrawAsset}
            onChange={(e) => setWithdrawAsset(e.target.value as 'USDC' | 'DAI' | 'LINK' | 'WETH')}
          >
            {assetMeta.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-xs text-gray-500 mb-1">金额</label>
          <input
            className="w-full border rounded-md px-3 py-2"
            placeholder="0.0"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            inputMode="decimal"
          />
          <div className="text-xs text-gray-500 mt-1">
            可提余额：{formattedSelectedATokenBalance} {withdrawAsset}
          </div>
          {withdrawAmount &&
            (() => {
              const dec = selectedAsset.decimals
              let warn = ''
              try {
                const input = parseUnits(withdrawAmount as `${number}`, dec)
                if (input > selectedAsset.balance) {
                  warn = '超过可提余额'
                }
              } catch {
                warn = '请输入有效金额'
              }
              return warn ? <div className="text-xs text-red-500 mt-1">{warn}</div> : null
            })()}
        </div>
        <button
          className="px-4 h-12 py-2 rounded-md bg-indigo-600 text-white disabled:opacity-50 mt-4"
          onClick={handleWithdraw}
          disabled={withdrawing || !scaAddress || !isConnected}
        >
          {withdrawing ? '提交中...' : '提现'}
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-2">说明：to 为你的智能账户地址；"全部"模式将使用最大值提取。</p>

      {/* 执行日志 */}
      {logs.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-700">执行日志</h3>
            <button onClick={clearLogs} className="text-xs text-gray-500 hover:text-gray-700">
              清空
            </button>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 max-h-64 overflow-y-auto">
            <div className="space-y-1 font-mono text-xs">
              {logs.map((log, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 ${
                    log.type === 'error' ? 'text-red-600' : log.type === 'success' ? 'text-green-600' : 'text-gray-600'
                  }`}
                >
                  <span className="text-gray-400 text-[10px] mt-0.5 flex-shrink-0">
                    {log.timestamp.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="break-all">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
