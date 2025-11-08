import React from 'react'
import { WagmiProvider as WagmiProviderOriginal, type State } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { wagmiConfig } from '@/config/wagmi'

// 配置 React Query，减少不必要的请求
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 数据保持新鲜的时间（默认 0，即立即过期）
      staleTime: 30_000, // 30 秒内数据被视为新鲜，不会重新请求
      // 缓存时间（默认 5 分钟）
      gcTime: 5 * 60 * 1000, // 5 分钟后清除未使用的缓存
      // 自动重新获取的频率（默认 false）
      refetchInterval: false, // 关闭自动轮询
      // 窗口重新获得焦点时是否重新获取（默认 true）
      refetchOnWindowFocus: false, // 关闭焦点刷新
      // 网络重连时是否重新获取（默认 true）
      refetchOnReconnect: true, // 保持网络重连时刷新
    },
  },
})

interface WagmiProviderProps {
  children: React.ReactNode
  initialState?: State
}

export function WagmiProvider({ children, initialState }: WagmiProviderProps) {
  return (
    <WagmiProviderOriginal config={wagmiConfig} initialState={initialState}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProviderOriginal>
  )
}
