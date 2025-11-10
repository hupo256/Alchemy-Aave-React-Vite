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

export const EVENT_SIGNATURES = {
  Supply: '0x2b627736bca15cd5381dcf80b0d2a7c33fa89f30bdd6b24a168268f37ff2e05f' as `0x${string}`,
  Borrow: '0xb3d084820fb1a9decffb176436bd02558d15fac9b0ddfed8c465bc7359d7dce0' as `0x${string}`,
  Repay: '0xa534c8dbe71f871f9f3530e97a74601fea17b426cae02e1c5aee42c96c784051' as `0x${string}`,
  Withdraw: '0x3115d1449a7b732c986cba18244e897a450f61e1bb8d589cd2e69e6c8924f9f7' as `0x${string}`,
}

export const TOKEN_SYMBOLS: Record<string, { symbol: string; decimals: number }> = {
  '0x94a9d9ac8a22534e3faca9f4e7f2e2cf85d5e4c8': { symbol: 'USDC', decimals: 6 },
  '0xff34b3d4aee8ddcd6f9afffb6fe49bd371b8a357': { symbol: 'DAI', decimals: 18 },
  '0xf8fb3713d459d7c1018bd0a49d19b4c44290ebe5': { symbol: 'LINK', decimals: 18 },
  '0xdd13e55209fd76afe204dbda4007c227904f0a81': { symbol: 'WETH', decimals: 18 },
}

async function parseAaveLog(log: Log): Promise<ParsedEvent | null> {
  try {
    let decoded: DecodedEventLog | null = null

    switch (log.topics[0]) {
      case EVENT_SIGNATURES.Supply:
        {
          const result = decodeEventLog({
            abi: [AAVE_EVENTS.Supply],
            data: log.data,
            topics: log.topics,
          })
          decoded = { eventName: 'deposit', args: result.args as any }
        }
        break
      case EVENT_SIGNATURES.Borrow:
        {
          const result = decodeEventLog({
            abi: [AAVE_EVENTS.Borrow],
            data: log.data,
            topics: log.topics,
          })
          decoded = { eventName: 'borrow', args: result.args as any }
        }
        break
      case EVENT_SIGNATURES.Repay:
        {
          const result = decodeEventLog({
            abi: [AAVE_EVENTS.Repay],
            data: log.data,
            topics: log.topics,
          })
          decoded = { eventName: 'repay', args: result.args as any }
        }
        break
      case EVENT_SIGNATURES.Withdraw:
        {
          const result = decodeEventLog({
            abi: [AAVE_EVENTS.Withdraw],
            data: log.data,
            topics: log.topics,
          })
          decoded = { eventName: 'withdraw', args: result.args as any }
        }
        break
    }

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
    const logs = await publicClient.getLogs({
      address: AAVE_V3_POOL_ADDRESS as `0x${string}`,
      events: Object.values(AAVE_EVENTS),
      fromBlock: 9597000n,
      toBlock: 'latest',
      args: {
        onBehalfOf: accountAddress,
        user: accountAddress,
      } as any,
    })

    const events = await Promise.all(logs.map(parseAaveLog))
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
    // staleTime: 30_000,
    // refetchInterval: 60_000,
  })
}
