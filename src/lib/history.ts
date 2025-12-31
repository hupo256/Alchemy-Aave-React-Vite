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
  status: 'success' | 'pending' | 'failed'
  participants?: Array<`0x${string}`>
  error?: string // 失败时的错误信息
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

type DecodedAaveEvent = {
  id: string
  type: ParsedEvent['type']
  asset: string
  amount: string
  txHash: `0x${string}`
  participants: Array<`0x${string}`>
  blockNumber?: bigint
  blockHash?: `0x${string}`
}

function decodeAaveLogMeta(log: Log): DecodedAaveEvent | null {
  try {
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
      txHash: (log.transactionHash ?? '0x0') as `0x${string}`,
      participants,
      blockNumber: (log as unknown as { blockNumber?: bigint }).blockNumber,
      blockHash: (log.blockHash ?? undefined) as `0x${string}` | undefined,
    }
  } catch (error) {
    console.error('解析事件失败:', error)
    return null
  }
}

async function hydrateTimestamps(events: DecodedAaveEvent[]): Promise<ParsedEvent[]> {
  const blockNumbersToFetch = new Set<bigint>()
  for (const event of events) {
    if (typeof event.blockNumber === 'bigint' && !blockTimestampCache.has(event.blockNumber)) {
      blockNumbersToFetch.add(event.blockNumber)
    }
  }

  await Promise.all(
    Array.from(blockNumbersToFetch).map(async (bn) => {
      const block = await publicClient.getBlock({ blockNumber: bn })
      blockTimestampCache.set(bn, Number(block.timestamp))
    })
  )

  return Promise.all(
    events.map(async (event) => {
      let timestamp: number | undefined
      if (typeof event.blockNumber === 'bigint' && blockTimestampCache.has(event.blockNumber)) {
        timestamp = blockTimestampCache.get(event.blockNumber)
      } else if (event.blockHash) {
        const block = await publicClient.getBlock({ blockHash: event.blockHash })
        timestamp = Number(block.timestamp)
      }

      return {
        id: event.id,
        type: event.type,
        asset: event.asset,
        amount: event.amount,
        txHash: event.txHash,
        timestamp: timestamp ? new Date(timestamp * 1000) : new Date(),
        status: 'success' as const,
        participants: event.participants,
      }
    })
  )
}

const LOG_BLOCK_LIMIT = 900n

function isLogSizeExceededError(err: unknown): boolean {
  try {
    if (!err) return false
    if (typeof err === 'object' && err !== null) {
      const anyErr = err as Record<string, unknown>
      if (typeof anyErr.message === 'string' && anyErr.message.includes('Log response size exceeded')) {
        return true
      }
      if (anyErr.error && typeof anyErr.error === 'object') {
        const errorObj = anyErr.error as Record<string, unknown>
        if (errorObj.code === -32005) return true
        if (typeof errorObj.message === 'string' && errorObj.message.includes('Log response size exceeded')) return true
      }
    }
  } catch {
    // ignore
  }
  return false
}

// 本地存储失败记录的工具函数
const FAILED_RECORDS_STORAGE_KEY = 'aave-failed-records'

export interface FailedRecord {
  id: string
  type: 'deposit' | 'borrow' | 'repay' | 'withdraw'
  asset: string
  amount: string
  timestamp: number
  error: string
  accountAddress: string
}

export function saveFailedRecord(record: Omit<FailedRecord, 'id' | 'timestamp'>): void {
  try {
    const existing = localStorage.getItem(FAILED_RECORDS_STORAGE_KEY)
    const records: FailedRecord[] = existing ? JSON.parse(existing) : []
    
    const newRecord: FailedRecord = {
      ...record,
      id: `failed-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    }
    
    records.push(newRecord)
    // 只保留最近 100 条失败记录
    const recentRecords = records.slice(-100)
    localStorage.setItem(FAILED_RECORDS_STORAGE_KEY, JSON.stringify(recentRecords))
  } catch (error) {
    console.error('保存失败记录时出错:', error)
  }
}

function getFailedRecords(accountAddress: `0x${string}`): ParsedEvent[] {
  try {
    const existing = localStorage.getItem(FAILED_RECORDS_STORAGE_KEY)
    if (!existing) return []
    
    const records: FailedRecord[] = JSON.parse(existing)
    const accountLower = accountAddress.toLowerCase()
    
    return records
      .filter((r) => r.accountAddress.toLowerCase() === accountLower)
      .map((r) => ({
        id: r.id,
        type: r.type,
        asset: r.asset,
        amount: r.amount,
        txHash: '0x0' as `0x${string}`, // 失败的交易没有 txHash
        timestamp: new Date(r.timestamp),
        status: 'failed' as const,
        error: r.error,
      }))
  } catch (error) {
    console.error('读取失败记录时出错:', error)
    return []
  }
}

export async function fetchAaveHistory(accountAddress: `0x${string}`): Promise<ParsedEvent[]> {
  try {
    // 每个 chunk 最大跨度受 RPC 限制（thirdweb 约 1000 blocks）
    const MAX_BLOCK_SPAN = LOG_BLOCK_LIMIT
    const MAX_CHUNKS = 80
    const TARGET_EVENT_COUNT = 300
    const MAX_EMPTY_CHUNKS = 4

    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    const latest = await publicClient.getBlockNumber()

    const seen = new Set<string>()
    const collected: DecodedAaveEvent[] = []

    let chunksProcessed = 0
    let end = latest
    let emptyChunks = 0

    while (end >= 0n && chunksProcessed < MAX_CHUNKS) {
      const start = end >= MAX_BLOCK_SPAN ? end - MAX_BLOCK_SPAN + 1n : 0n
      const beforeChunk = collected.length

      const acct = accountAddress.toLowerCase()
      let attempts = 0

      while (attempts < 5) {
        try {
          const chunkLogs = await publicClient.getLogs({
            address: AAVE_V3_POOL_ADDRESS as `0x${string}`,
            fromBlock: start,
            toBlock: end,
          })

          for (const log of chunkLogs) {
            const key = `${log.transactionHash}-${log.logIndex}`
            if (seen.has(key)) continue

            const decoded = decodeAaveLogMeta(log)
            if (!decoded) continue

            const related = decoded.participants.some((p) => p.toLowerCase() === acct)
            if (!related) continue

            seen.add(key)
            collected.push(decoded)
          }

          break
        } catch (err) {
          attempts += 1
          if (isRateLimitError(err)) {
            const backoff = 500 * attempts * attempts
            console.warn('Rate limited when fetching logs, backing off ms=', backoff, {
              from: start.toString(),
              to: end.toString(),
            })
            await sleep(backoff)
            continue
          }

          if (isLogSizeExceededError(err)) {
            console.warn('Log response size exceeded even after limiting span, skip chunk', {
              from: start.toString(),
              to: end.toString(),
            })
            break
          }

          if (attempts >= 5) {
            console.warn('getLogs failed after retries, skip chunk', {
              from: start.toString(),
              to: end.toString(),
              error: err,
            })
            break
          }
          await sleep(300 * attempts)
        }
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

    const events = await hydrateTimestamps(collected)
    console.log('[fetchAaveHistory ] Parsed Events:', events)

    // 合并链上的成功记录和本地存储的失败记录
    const failedRecords = getFailedRecords(accountAddress)
    const allEvents = [...events, ...failedRecords]
    
    return allEvents.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  } catch (error) {
    console.error('获取历史记录失败:', error)
    // 即使链上查询失败，也返回本地存储的失败记录
    return getFailedRecords(accountAddress)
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
