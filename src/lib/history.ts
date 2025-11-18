import { createPublicClient, http, parseAbiItem, type Log, decodeEventLog, formatUnits } from 'viem'
import { sepolia } from 'viem/chains'
import { useQuery } from '@tanstack/react-query'
import { AAVE_V3_POOL_ADDRESS } from '@/config/constants'

interface DecodedEventLog {
  eventName: string
  args: {
    reserve: `0x${string}`
    amount: bigint
    user?: `0x${string}`
    onBehalfOf?: `0x${string}`
    repayer?: `0x${string}`
    to?: `0x${string}`
    interestRateMode?: number
    referralCode?: number
    useATokens?: boolean
  }
}

export interface ParsedEvent {
  id: string
  type: 'deposit' | 'borrow' | 'repay' | 'withdraw'
  asset: string
  amount: string
  txHash: `0x${string}`
  timestamp: Date
  status: 'success'
  participants?: Array<`0x${string}`>
}

export const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
})

export const AAVE_EVENTS = {
  Supply: parseAbiItem(
    'event Supply(address indexed reserve,address user,address indexed onBehalfOf,uint256 amount,uint16 indexed referralCode)'
  ),
  Borrow: parseAbiItem(
    'event Borrow(address indexed reserve,address user,address indexed onBehalfOf,uint256 amount,uint8 interestRateMode,uint256 borrowRate,uint16 indexed referralCode)'
  ),
  Repay: parseAbiItem('event Repay(address indexed reserve,address indexed user,address indexed repayer,uint256 amount,bool useATokens)'),
  Withdraw: parseAbiItem('event Withdraw(address indexed reserve,address indexed user,address indexed to,uint256 amount)'),
} as const

export const TOKEN_SYMBOLS: Record<string, { symbol: string; decimals: number }> = {
  '0x94a9d9ac8a22534e3faca9f4e7f2e2cf85d5e4c8': { symbol: 'USDC', decimals: 6 },
  '0xff34b3d4aee8ddcd6f9afffb6fe49bd371b8a357': { symbol: 'DAI', decimals: 18 },
  '0xf8fb3713d459d7c1018bd0a49d19b4c44290ebe5': { symbol: 'LINK', decimals: 18 },
  '0xdd13e55209fd76afe204dbda4007c227904f0a81': { symbol: 'WETH', decimals: 18 },
}

// 缓存 block timestamp，避免为每个 log 都请求区块信息导致大量请求
const blockTimestampCache = new Map<bigint, number>()

function isRateLimitError(err: unknown): boolean {
  try {
    if (!err) return false
    if (err instanceof Error) {
      const m = err.message || ''
      if (m.toLowerCase().includes('rate limit')) return true
      if (m.includes('429')) return true
    }
    if (typeof err === 'object' && err !== null) {
      const anyErr = err as Record<string, unknown>
      if (typeof anyErr.status === 'number' && anyErr.status === 429) return true
      if (anyErr.response && typeof anyErr.response === 'object') {
        const resp = anyErr.response as Record<string, unknown>
        if (typeof resp.status === 'number' && resp.status === 429) return true
        if (resp.data && typeof resp.data === 'object') {
          const data = resp.data as Record<string, unknown>
          if (typeof data.message === 'string' && data.message.toLowerCase().includes('rate limit')) return true
        }
      }
    }
  } catch {
    // ignore
  }
  return false
}

async function parseAaveLog(log: Log): Promise<ParsedEvent | null> {
  try {
    // 更健壮：不依赖预计算的 topic 常量，逐个尝试解码
    const nameMap: { [K in keyof typeof AAVE_EVENTS]: ParsedEvent['type'] } = {
      Supply: 'deposit',
      Borrow: 'borrow',
      Repay: 'repay',
      Withdraw: 'withdraw',
    }

    const tryDecode = <T extends keyof typeof AAVE_EVENTS>(key: T): DecodedEventLog | null => {
      try {
        const result = decodeEventLog({
          abi: [AAVE_EVENTS[key]],
          data: log.data,
          topics: log.topics,
        })
        return { eventName: nameMap[key], args: result.args as DecodedEventLog['args'] }
      } catch {
        return null
      }
    }

    const decoded = tryDecode('Supply') || tryDecode('Borrow') || tryDecode('Repay') || tryDecode('Withdraw')

    if (!decoded) {
      return null
    }

    // 优先使用 blockNumber 缓存，减少对 RPC 的调用频率
    let blockTimestamp: number | undefined = undefined
    const bn = (log as unknown as { blockNumber?: bigint }).blockNumber
    if (typeof bn === 'bigint') {
      if (blockTimestampCache.has(bn)) {
        blockTimestamp = blockTimestampCache.get(bn)
      } else {
        const b = await publicClient.getBlock({ blockNumber: bn })
        blockTimestamp = Number(b.timestamp)
        blockTimestampCache.set(bn, blockTimestamp)
      }
    } else if (log.blockHash) {
      const b = await publicClient.getBlock({ blockHash: log.blockHash })
      blockTimestamp = Number(b.timestamp)
    }

    const tokenInfo = TOKEN_SYMBOLS[decoded.args.reserve.toLowerCase()]
    if (!tokenInfo) {
      console.warn('未知代币地址:', decoded.args.reserve)
      return null
    }

    const amount = formatUnits(decoded.args.amount, tokenInfo.decimals)

    const participants: Array<`0x${string}`> = []
    if (decoded.args.user) participants.push(decoded.args.user)
    if (decoded.args.onBehalfOf) participants.push(decoded.args.onBehalfOf)
    if (decoded.args.repayer) participants.push(decoded.args.repayer)
    if (decoded.args.to) participants.push(decoded.args.to)

    return {
      id: `${log.blockNumber}-${log.logIndex}`,
      type: decoded.eventName.toLowerCase() as ParsedEvent['type'],
      asset: tokenInfo.symbol,
      amount,
      txHash: log.transactionHash || '0x0',
      timestamp: blockTimestamp ? new Date(blockTimestamp * 1000) : new Date(),
      status: 'success',
      participants,
    }
  } catch (error) {
    console.error('解析事件失败:', error)
    return null
  }
}

export async function fetchAaveHistory(accountAddress: `0x${string}`): Promise<ParsedEvent[]> {
  try {
    // 扫描策略：扩大每个 chunk 范围，减少 chunk 数量，从而降低 RPC 请求频率并覆盖更久历史
    const MAX_BLOCK_SPAN = 10000n
    const MAX_CHUNKS = 12
    const TARGET_EVENT_COUNT = 300
    const MAX_EMPTY_CHUNKS = 4

    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    const latest = await publicClient.getBlockNumber()

    type EventArgs = Partial<{
      reserve: `0x${string}`
      user: `0x${string}`
      onBehalfOf: `0x${string}`
      repayer: `0x${string}`
      to: `0x${string}`
    }>
    type EventConfig = { key: keyof typeof AAVE_EVENTS; argsList: EventArgs[] }

    const eventConfigs: EventConfig[] = [
      { key: 'Supply', argsList: [] },
      { key: 'Borrow', argsList: [] },
      { key: 'Repay', argsList: [] },
      { key: 'Withdraw', argsList: [] },
    ]

    const seen = new Set<string>()
    const collected: Log[] = []

    let chunksProcessed = 0
    let end = latest
    let emptyChunks = 0

    while (end >= 0n && chunksProcessed < MAX_CHUNKS) {
      const start = end >= MAX_BLOCK_SPAN ? end - MAX_BLOCK_SPAN : 0n
      const beforeChunk = collected.length

      // 对每种事件类型每个 chunk 仅请求一次日志，随后根据 decoded args 进行 accountAddress 过滤，减少请求次数
      for (const config of eventConfigs) {
        let attempts = 0
        while (attempts < 5) {
          try {
            const chunkLogs = await publicClient.getLogs({
              address: AAVE_V3_POOL_ADDRESS as `0x${string}`,
              event: AAVE_EVENTS[config.key],
              fromBlock: start,
              toBlock: end,
            })

            for (const log of chunkLogs) {
              // 仅在解码后检查是否与 accountAddress 相关，减少按 args 的重复查询
              const key = `${log.transactionHash}-${log.logIndex}`
              if (seen.has(key)) continue
              // 尝试快速解码并检查是否相关
              const decoded = await parseAaveLog(log)
              if (!decoded) continue

              // 只收集与该 accountAddress 相关的事件（通过 participants 过滤）
              const acct = accountAddress.toLowerCase()
              const related = decoded.participants && decoded.participants.some((p) => p.toLowerCase() === acct)
              if (related) {
                seen.add(key)
                collected.push(log)
              }
            }

            break
          } catch (err) {
            attempts += 1
            // 如果是 429，指数退避等待更久
            if (isRateLimitError(err)) {
              const backoff = 500 * attempts * attempts
              console.warn('Rate limited when fetching logs, backing off ms=', backoff, {
                from: start.toString(),
                to: end.toString(),
                event: config.key,
              })
              await sleep(backoff)
              continue
            }

            if (attempts >= 5) {
              console.warn('getLogs failed after retries, skip chunk', {
                event: config.key,
                from: start.toString(),
                to: end.toString(),
                error: err,
              })
              break
            }
            await sleep(300 * attempts)
          }
        }
        // 在不同事件间稍作延迟
        await sleep(200)
      }

      if (start === 0n || collected.length >= TARGET_EVENT_COUNT) {
        break
      }

      emptyChunks = collected.length === beforeChunk ? emptyChunks + 1 : 0
      if (emptyChunks >= MAX_EMPTY_CHUNKS) {
        break
      }

      end = start - 1n
      chunksProcessed += 1
    }

    const events = await Promise.all(collected.map(parseAaveLog))
    console.log('[fetchAaveHistory ] Parsed Events:', events)

    return events.filter((event): event is ParsedEvent => event !== null).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  } catch (error) {
    console.error('获取历史记录失败:', error)
    return []
  }
}

export function useAaveHistory(accountAddress?: `0x${string}`) {
  return useQuery({
    queryKey: ['aave-history', accountAddress],
    queryFn: () => (accountAddress ? fetchAaveHistory(accountAddress) : Promise.resolve([])),
    enabled: !!accountAddress,
    staleTime: 5 * 60 * 1000, // 5 分钟缓存
    refetchOnWindowFocus: false, // 禁用窗口聚焦时自动刷新
    refetchOnMount: false, // 禁用组件挂载时自动刷新
  })
}
