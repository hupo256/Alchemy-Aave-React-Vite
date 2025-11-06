import { useAccount } from 'wagmi'
import { useState } from 'react'
import { parseUnits, formatUnits, type Hash } from 'viem'
import {
  createAASmartAccount,
  createAASmartAccountUnsponsored,
  sendUserOperation,
  waitForUserOperation,
  isGasSponsoredEnabled,
} from '@/lib/aa'
import {
  createAaveDepositSupertransaction,
  isAssetListedInAave,
  diagnoseSupply,
  fetchReservesWithCaps,
  discoverDataProviderFromPool,
  type ReserveCapInfo,
} from '@/lib/aave'
import {
  USDC_ADDRESS,
  AAVE_V3_POOL_ADDRESS,
  ALCHEMY_GAS_MANAGER_POLICY_ID,
  ENTRY_POINT_ADDRESS,
  SIMPLE_ACCOUNT_FACTORY_ADDRESS,
  WETH_ADDRESS,
} from '@/config/constants'
import { getBalance } from '@/lib/balance'
import { getUsdcBalance } from '@/lib/usdc'
import { buildApproveCall, MAX_UINT256, getAllowance } from '@/lib/erc20'
import { buildWethDepositCall } from '@/lib/weth'
import { useAaAddress, useAllowanceUSDC, useInvalidate, useUsdcBalance, useEthBalance } from '@/lib/queries'

export function AaveDeposit() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const [isDepositing, setIsDepositing] = useState(false)
  const [txHash, setTxHash] = useState<Hash | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hcMsg, setHcMsg] = useState<string | null>(null)
  const [hcRunning, setHcRunning] = useState(false)
  const [forceUnsponsored, setForceUnsponsored] = useState(true)
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const { data: allowance, isFetching: isAllowLoading } = useAllowanceUSDC(scaAddress)
  const { data: aaUsdc } = useUsdcBalance(scaAddress)
  const { data: aaEth } = useEthBalance(scaAddress)
  const invalidate = useInvalidate()
  // 仅保留必要状态；提供 WETH 备选入金路径以绕过 USDC Supply Cap 满额
  const [wrapEthAmount, setWrapEthAmount] = useState('')
  const [detectedWeth, setDetectedWeth] = useState<string>('')
  const [detectingWeth, setDetectingWeth] = useState(false)
  // 允许在本次会话中临时覆盖 WETH 地址
  const [currentWethAddress, setCurrentWethAddress] = useState<string>(WETH_ADDRESS)
  // reserves 列表
  const [reserves, setReserves] = useState<ReserveCapInfo[] | null>(null)
  const [loadingReserves, setLoadingReserves] = useState(false)
  const [dataProviderAddr, setDataProviderAddr] = useState<string>('')
  const [discoveringProvider, setDiscoveringProvider] = useState(false)

  function toReadableError(err: unknown): string {
    const raw =
      typeof err === 'object' && err && 'message' in err ? String((err as { message?: string }).message) : String(err)
    // Aave 常见错误码友好化：'51' = SUPPLY_CAP_EXCEEDED
    if (/\breason:\s*51\b/.test(raw) || raw.includes('SUPPLY_CAP_EXCEEDED')) {
      return 'Aave 拒绝存款：该资产的 Supply Cap（供给上限）已满，暂不接受新的存款。请改用其它资产/市场，或稍后再试。'
    }
    if (raw.includes('execution reverted')) {
      return '链上模拟失败（execution reverted）：请检查 AA ETH 余额、USDC 余额/小数位与合约地址是否正确。若未启用 Paymaster，请为 AA 充值少量 ETH。'
    }
    if (raw.includes('eth_estimateUserOperationGas')) {
      return '无法估算 UserOperation 的 gas：常见为余额不足或参数错误。'
    }
    return raw
  }

  async function preflightChecks(sca: `0x${string}`, amountStr: string) {
    // 1) 金额校验
    const parsed = parseUnits(amountStr, 6)
    if (parsed <= 0n) {
      throw new Error('金额必须大于 0')
    }

    // 2) 余额校验（USDC / ETH）优先用缓存，缺失时即时查询
    const usdcBal = aaUsdc ?? (await getUsdcBalance(sca as `0x${string}`))
    const ethBal = aaEth ?? (await getBalance(sca as `0x${string}`))

    if (usdcBal < parsed) {
      throw new Error(`USDC 余额不足：当前 ${Number(usdcBal) / 1e6} USDC，拟存入 ${Number(parsed) / 1e6} USDC。`)
    }

    // 未启用赞助时，建议 AA 至少持有 0.002 ETH
    if (!isGasSponsoredEnabled()) {
      const min = parseUnits('0.002', 18)
      if (ethBal < min) {
        throw new Error(
          `AA ETH 余额过低：当前 ${formatUnits(ethBal, 18)} ETH，建议 ≥ ${formatUnits(min, 18)} ETH，或启用 Paymaster。`
        )
      }
    }

    return parsed
  }

  // 以上改为使用 React Query 共享缓存
  // 统一格式化 USDC 数字的展示
  function formatUsdcDisplay(value?: bigint | null): string {
    if (value == null) return '--'
    if (value === MAX_UINT256) return '无限（Max）'
    const s = formatUnits(value, 6)
    const [intRaw, fracRaw = ''] = s.split('.')
    const intWithSep = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    const frac = fracRaw.slice(0, 6).replace(/0+$/g, '')
    return frac ? `${intWithSep}.${frac} USDC` : `${intWithSep} USDC`
  }

  async function handleApprove(max: boolean) {
    if (!eoaAddress || !scaAddress) return
    setError(null)
    try {
      const client = forceUnsponsored
        ? await createAASmartAccountUnsponsored(eoaAddress)
        : await createAASmartAccount(eoaAddress)
      const value = max ? MAX_UINT256 : 0n
      // 如未启用赞助，再做一次 ETH 余额建议校验
      if (!isGasSponsoredEnabled()) {
        const eth = await getBalance(scaAddress)
        const min = parseUnits('0.002', 18)
        if (eth < min) throw new Error('AA ETH 过低，授权操作可能失败，请为 AA 充值或启用 Paymaster')
      }
      const call = buildApproveCall(USDC_ADDRESS, AAVE_V3_POOL_ADDRESS, value)
      let userOpHash: Hash
      try {
        userOpHash = await sendUserOperation(client, [{ to: call.to as `0x${string}`, data: call.data }])
        await waitForUserOperation(client, userOpHash)
      } catch (err) {
        const msg = (err as { message?: string })?.message || ''
        const paymasterFailed = msg.includes('alchemy_requestGasAndPaymasterAndData') || msg.includes('paymaster')
        if (paymasterFailed && !forceUnsponsored) {
          // 回退为无赞助路径再试一次
          const unsponsored = await createAASmartAccountUnsponsored(eoaAddress)
          userOpHash = await sendUserOperation(unsponsored, [{ to: call.to as `0x${string}`, data: call.data }])
          await waitForUserOperation(unsponsored, userOpHash)
        } else {
          throw err
        }
      }
      // 成功后刷新缓存
      invalidate.allowanceUSDC(scaAddress)
    } catch (err) {
      setError(toReadableError(err))
    } finally {
      // no-op
    }
  }

  async function handleDeposit() {
    if (!eoaAddress || !amount) return

    setIsDepositing(true)
    setError(null)
    setTxHash(null)

    try {
      // Step 1: Create smart account（可强制自付 gas）
      const smartAccount = forceUnsponsored
        ? await createAASmartAccountUnsponsored(eoaAddress)
        : await createAASmartAccount(eoaAddress)
      const smartAccountAddress = smartAccount.account?.address

      if (!smartAccountAddress) {
        throw new Error('Failed to get smart account address')
      }

      // Step 2: 前置检查（金额/余额/ETH）并得到标准化金额
      const amountInWei = await preflightChecks(smartAccountAddress, amount)

      // Step 3: 构建调用（先判断授权是否足够，足够则只发存款；不足则两步）
      const calls = createAaveDepositSupertransaction(USDC_ADDRESS, amountInWei, smartAccountAddress)
      const approveCall = calls[0]
      const depositCall = calls[1]
      const hasAllowance = allowance != null && allowance >= amountInWei

      // Step 4: Send user operation（若赞助失败则自动回退到自付 gas）
      console.log('Sending user operation...')
      let userOpHash: Hash
      try {
        if (hasAllowance) {
          // 直接存款
          userOpHash = await sendUserOperation(smartAccount, [depositCall])
        } else {
          // 两步：先授权再存款（同一个 client，若失败再回退）
          const u1 = await sendUserOperation(smartAccount, [approveCall])
          await waitForUserOperation(smartAccount, u1)
          invalidate.allowanceUSDC(smartAccountAddress)
          userOpHash = await sendUserOperation(smartAccount, [depositCall])
        }
      } catch (err) {
        const msg = (err as unknown as { message?: string })?.message || ''
        const isPaymasterFail = msg.includes('alchemy_requestGasAndPaymasterAndData') || msg.includes('paymaster')
        const isSimRevert = msg.includes('execution reverted') || msg.includes('eth_estimateUserOperationGas')

        if (isPaymasterFail && !forceUnsponsored) {
          console.warn('Paymaster 赞助失败，回退为自付 gas 路径重试...')
          // 再做一次 ETH 余额检查
          await preflightChecks(smartAccountAddress, amount)
          const unsponsored = await createAASmartAccountUnsponsored(eoaAddress)
          try {
            if (hasAllowance) {
              userOpHash = await sendUserOperation(unsponsored, [depositCall])
            } else {
              // 无赞助重试时，同样使用安全授权（先 0 再 amount）
              const approveZero = buildApproveCall(USDC_ADDRESS, AAVE_V3_POOL_ADDRESS, 0n)
              const approveAmount = buildApproveCall(USDC_ADDRESS, AAVE_V3_POOL_ADDRESS, amountInWei)
              const u1 = await sendUserOperation(unsponsored, [
                { to: approveZero.to as `0x${string}`, data: approveZero.data },
                { to: approveAmount.to as `0x${string}`, data: approveAmount.data },
              ])
              await waitForUserOperation(unsponsored, u1)
              invalidate.allowanceUSDC(smartAccountAddress)
              userOpHash = await sendUserOperation(unsponsored, [depositCall])
            }
          } catch (err2) {
            const msg2 = (err2 as unknown as { message?: string })?.message || ''
            const isSimRevert2 = msg2.includes('execution reverted') || msg2.includes('eth_estimateUserOperationGas')
            if (isSimRevert2) {
              // 若仍模拟失败，则明确提示可能为策略白名单/限额未覆盖目标合约
              throw new Error(
                '估算失败：可能是 Gas Manager 策略未覆盖目标合约（USDC/Aave Pool）或限额不足。可改用自付 gas，或调整策略白名单后重试。'
              )
            }
            throw err2
          }
        } else if (isSimRevert) {
          console.warn('估算阶段回滚，改为两步交易（安全授权→存款）...')
          try {
            // 安全授权：先清零再设置到目标额度，兼容少数代币的授权修改限制
            const approveZero = buildApproveCall(USDC_ADDRESS, AAVE_V3_POOL_ADDRESS, 0n)
            const approveAmount = buildApproveCall(USDC_ADDRESS, AAVE_V3_POOL_ADDRESS, amountInWei)
            const u1 = await sendUserOperation(smartAccount, [
              { to: approveZero.to as `0x${string}`, data: approveZero.data },
              { to: approveAmount.to as `0x${string}`, data: approveAmount.data },
            ])
            await waitForUserOperation(smartAccount, u1)
            invalidate.allowanceUSDC(smartAccountAddress)
            userOpHash = await sendUserOperation(smartAccount, [depositCall])
          } catch (err3) {
            // 若两步仍失败，尝试判断是否为资产未上架导致
            const listed = await isAssetListedInAave(USDC_ADDRESS as `0x${string}`)
            if (!listed) {
              throw new Error(
                'Aave 市场中未找到当前 USDC 资产（未上架/不同地址），请核对 USDC_ADDRESS 是否为 Aave Sepolia 市场所用代币。'
              )
            }
            // 进一步诊断：直接模拟 supply，捕获具体 revert reason
            const diag = await diagnoseSupply(
              USDC_ADDRESS as `0x${string}`,
              amountInWei,
              smartAccountAddress as `0x${string}`
            )
            if (!diag.ok) {
              throw new Error('模拟 supply 失败：' + diag.message)
            }
            throw err3
          }
        } else {
          throw err
        }
      }
      console.log('UserOp hash:', userOpHash)

      // Step 5: Wait for transaction
      console.log('Waiting for transaction...')
      const txHash = await waitForUserOperation(smartAccount, userOpHash)
      console.log('Transaction hash:', txHash)

      setTxHash(txHash)
      setAmount('')
    } catch (err) {
      console.error('Deposit failed:', err)
      setError(toReadableError(err))
    } finally {
      setIsDepositing(false)
    }
  }

  // 其他资产与 WETH 相关操作已移除
  async function handleWrapAndSupplyWeth() {
    if (!eoaAddress) return
    if (!wrapEthAmount || parseFloat(wrapEthAmount) <= 0) return
    setIsDepositing(true)
    setError(null)
    setTxHash(null)
    try {
      const client = forceUnsponsored
        ? await createAASmartAccountUnsponsored(eoaAddress)
        : await createAASmartAccount(eoaAddress)
      const sca = client.account?.address as `0x${string}`
      const amountWei = parseUnits(wrapEthAmount, 18)

      // 检查 WETH 是否确实在 Aave 池中上架
      const listed = await isAssetListedInAave(currentWethAddress as `0x${string}`)
      if (!listed) {
        throw new Error(
          '当前配置的 WETH 未在 Aave 市场中上架，请在“资产清单”中确认 WETH 地址，并在 .env 设置 VITE_WETH_ADDRESS 后重试。你也可以先点击“一键识别 WETH”并用本次会话地址尝试。'
        )
      }

      // 包裹 WETH 需要等额 ETH 作为 value
      const ethBal = aaEth ?? (await getBalance(sca))
      if (ethBal < amountWei) {
        throw new Error(`AA ETH 不足：当前 ${formatUnits(ethBal, 18)} ETH，拟包裹 ${wrapEthAmount} ETH`)
      }

      // allowance 检查（WETH -> AavePool）
      const allo = await getAllowance(currentWethAddress as `0x${string}`, sca, AAVE_V3_POOL_ADDRESS)
      const needApprove = allo < amountWei

      const calls: { to: `0x${string}`; data: `0x${string}`; value?: bigint }[] = []
      const wethDeposit = buildWethDepositCall(currentWethAddress as `0x${string}`, amountWei)
      calls.push({ to: wethDeposit.to as `0x${string}`, data: wethDeposit.data, value: amountWei })
      if (needApprove) {
        const zero = buildApproveCall(currentWethAddress as `0x${string}`, AAVE_V3_POOL_ADDRESS, 0n)
        const amt = buildApproveCall(currentWethAddress as `0x${string}`, AAVE_V3_POOL_ADDRESS, amountWei)
        calls.push({ to: zero.to as `0x${string}`, data: zero.data })
        calls.push({ to: amt.to as `0x${string}`, data: amt.data })
      }
      const supply = createAaveDepositSupertransaction(currentWethAddress as `0x${string}`, amountWei, sca)[1]
      calls.push({ to: supply.to as `0x${string}`, data: supply.data })

      const uo = await sendUserOperation(client, calls)
      const tx = await waitForUserOperation(client, uo)
      setTxHash(tx)
      setWrapEthAmount('')
    } catch (e) {
      setError(toReadableError(e))
    } finally {
      setIsDepositing(false)
    }
  }

  async function autoDetectWeth() {
    try {
      setDetectingWeth(true)
      setError(null)
      const list = await fetchReservesWithCaps(undefined)
      const item = list.find((r) => (r.symbol || '').toUpperCase() === 'WETH')
      if (item?.asset) setDetectedWeth(item.asset)
      if (!item) throw new Error('在当前市场的清单中未找到 WETH，请确认已切到正确的网络/市场')
    } catch (e) {
      setError(toReadableError(e))
    } finally {
      setDetectingWeth(false)
    }
  }

  async function refreshReserves() {
    setLoadingReserves(true)
    setError(null)
    try {
      const provider =
        dataProviderAddr && dataProviderAddr !== '0x0000000000000000000000000000000000000000'
          ? (dataProviderAddr as `0x${string}`)
          : undefined
      const data = await fetchReservesWithCaps(provider)
      setReserves(data)
    } catch (e) {
      setError(toReadableError(e))
    } finally {
      setLoadingReserves(false)
    }
  }

  async function autoDiscoverProvider() {
    setDiscoveringProvider(true)
    setError(null)
    try {
      const addr = await discoverDataProviderFromPool()
      setDataProviderAddr(addr)
    } catch (e) {
      setError(toReadableError(e))
    } finally {
      setDiscoveringProvider(false)
    }
  }

  if (!isConnected) return null

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Aave V3 Deposit (Supertransaction)</h2>

      <div className="space-y-4">
        {/* 赞助健康检查 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="text-blue-800 font-semibold">赞助健康检查</div>
            <button
              onClick={() => {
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

                // 建议策略白名单
                lines.push('— 建议将以下地址加入策略：')
                lines.push(`  • EntryPoint v0.6：${ENTRY_POINT_ADDRESS}`)
                lines.push(`  • SimpleAccountFactory（如需部署）：${SIMPLE_ACCOUNT_FACTORY_ADDRESS}`)
                lines.push(`  • USDC（Aave 上架）：${USDC_ADDRESS}`)
                lines.push(`  • Aave V3 Pool：${AAVE_V3_POOL_ADDRESS}`)
                lines.push('— 建议允许方法选择器：')
                lines.push('  • approve(address,uint256)：0x095ea7b3')
                lines.push('  • supply(address,uint256,address,uint16)：0x617ba037')

                // 动态校验：USDC 是否被 Aave 池列为可用资产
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
              }}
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

        {/* Aave 市场资产清单（含 Supply Cap） */}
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
                        当前供应（aToken totalSupply）:{' '}
                        <span className="font-mono">
                          {cur != null && r.decimals != null ? formatUnits(cur, r.decimals) : '--'}
                        </span>
                      </div>
                      <div>
                        Supply Cap:{' '}
                        <span className="font-mono">
                          {cap != null && r.decimals != null ? formatUnits(cap, r.decimals) : '--'}
                        </span>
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

        {scaAddress && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600">当前 USDC 授权（AA → Aave Pool）</div>
                <div className="font-mono text-base">
                  {isAllowLoading || allowance == null ? '查询中…' : formatUsdcDisplay(allowance)}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleApprove(true)}
                  disabled={isAllowLoading}
                  className="px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
                >
                  一键授权（Max）
                </button>
                <button
                  onClick={() => handleApprove(false)}
                  disabled={isAllowLoading}
                  className="px-3 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 disabled:bg-gray-300"
                >
                  重置授权（清零）
                </button>
              </div>
            </div>
            <div className="text-xs text-gray-500 mt-2">* 存款时也会自动处理授权，但你可在此手动预先管理授权额度。</div>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Amount (USDC)</label>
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

        {/* 备选方案：USDC Supply Cap 满时，改用 ETH→WETH 存款 */}
        <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="text-sm font-semibold text-gray-800 mb-2">备选方案：改用 WETH 存款</div>
          <p className="text-xs text-gray-600 mb-2">
            当 USDC 的 Supply Cap 已满时，可将 ETH 包裹为 WETH 后存入 Aave。需要 AA 账户持有等额 ETH（用于包裹），gas
            可由 Paymaster 赞助或 AA 自付。
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-600 mb-2">
            <span>当前 WETH 地址：</span>
            <span className="font-mono">{currentWethAddress}</span>
            <button
              onClick={autoDetectWeth}
              className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-100"
              disabled={detectingWeth}
            >
              {detectingWeth ? '识别中…' : '一键识别 WETH'}
            </button>
            {detectedWeth && (
              <>
                <span className="ml-2">
                  发现：<span className="font-mono">{detectedWeth}</span>
                </span>
                <button
                  onClick={() => setCurrentWethAddress(detectedWeth)}
                  className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-100"
                >
                  临时使用
                </button>
                <span className="text-gray-500">（永久生效请写入 .env: VITE_WETH_ADDRESS）</span>
              </>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2 items-center">
            <input
              type="number"
              value={wrapEthAmount}
              onChange={(e) => setWrapEthAmount(e.target.value)}
              placeholder="0.0"
              step="0.001"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isDepositing}
            />
            <button
              onClick={handleWrapAndSupplyWeth}
              disabled={isDepositing || !wrapEthAmount || parseFloat(wrapEthAmount) <= 0}
              className="px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:bg-gray-400"
            >
              使用 ETH → WETH 存款
            </button>
          </div>
          <div className="text-[11px] text-gray-500 mt-2">WETH 地址：{currentWethAddress}</div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 text-sm font-semibold">Error:</p>
            <p className="text-red-700 text-sm mt-1">{error}</p>
          </div>
        )}

        {txHash && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 text-sm font-semibold mb-2">✅ Deposit Successful!</p>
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

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm hidden">
          <p className="font-semibold text-yellow-800 mb-2">📝 工作原理：</p>
          <ol className="list-decimal list-inside space-y-1 text-yellow-700">
            <li>授权 Aave 资金池使用 USDC</li>
            <li>将 USDC 存入 Aave V3 资金池</li>
            <li>两个操作打包在单个 UserOperation 中</li>
          </ol>
          <p className="mt-2 text-xs text-yellow-600">确保你的智能账户在 Sepolia 测试网上有 USDC 代币！</p>
        </div>
      </div>
    </div>
  )
}
