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

    const block = await publicClient.getBlock({
      blockHash: log.blockHash || '0x0',
    })

    const tokenInfo = TOKEN_SYMBOLS[decoded.args.reserve.toLowerCase()]
    if (!tokenInfo) {
      console.warn('未知代币地址:', decoded.args.reserve)
      return null
    }

    const amount = formatUnits(decoded.args.amount, tokenInfo.decimals)

    return {
      id: `${log.blockNumber}-${log.logIndex}`,
      type: decoded.eventName.toLowerCase() as ParsedEvent['type'],
      asset: tokenInfo.symbol,
      amount,
      txHash: log.transactionHash || '0x0',
      timestamp: new Date(Number(block.timestamp) * 1000),
      status: 'success',
    }
  } catch (error) {
    console.error('解析事件失败:', error)
    return null
  }
}

export async function fetchAaveHistory(accountAddress: `0x${string}`): Promise<ParsedEvent[]> {
  try {
    const MAX_BLOCK_SPAN = 1000n
    const MAX_CHUNKS = 8 // 减少扫描窗口，降低请求频率
    const TARGET_EVENT_COUNT = 100 // 减少目标事件数
    const MAX_EMPTY_CHUNKS = 3 // 减少空窗口容忍度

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
      { key: 'Supply', argsList: [{ onBehalfOf: accountAddress }] },
      { key: 'Borrow', argsList: [{ onBehalfOf: accountAddress }] },
      { key: 'Repay', argsList: [{ user: accountAddress }, { repayer: accountAddress }] },
      { key: 'Withdraw', argsList: [{ user: accountAddress }, { to: accountAddress }] },
    ]

    const seen = new Set<string>()
    const collected: Log[] = []

    let chunksProcessed = 0
    let end = latest
    let emptyChunks = 0

    while (end >= 0n && chunksProcessed < MAX_CHUNKS) {
      const start = end >= MAX_BLOCK_SPAN ? end - MAX_BLOCK_SPAN : 0n
      const beforeChunk = collected.length

      for (const config of eventConfigs) {
        for (const args of config.argsList) {
          let attempts = 0
          while (attempts < 3) {
            try {
              const chunkLogs = await publicClient.getLogs({
                address: AAVE_V3_POOL_ADDRESS as `0x${string}`,
                event: AAVE_EVENTS[config.key],
                fromBlock: start,
                toBlock: end,
                args,
              })
              for (const log of chunkLogs) {
                const key = `${log.transactionHash}-${log.logIndex}`
                if (!seen.has(key)) {
                  seen.add(key)
                  collected.push(log)
                }
              }
              break
            } catch (err) {
              attempts += 1
              if (attempts >= 3) {
                console.warn('getLogs failed, skip chunk', {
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
          await sleep(300) // 增加延迟，避免 429 错误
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
