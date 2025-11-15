import { useState } from 'react'

interface RefreshButtonProps {
  onRefresh: () => void | Promise<void>
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function RefreshButton({ onRefresh, className = '', size = 'md' }: RefreshButtonProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await onRefresh()
    } finally {
      // 保持动画至少 500ms，让用户看到反馈
      setTimeout(() => setIsRefreshing(false), 500)
    }
  }

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }

  return (
    <button
      onClick={handleRefresh}
      disabled={isRefreshing}
      className={`bg-white/25 inline-flex items-center justify-center p-2 rounded-lg transition-all hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      title="刷新数据"
      aria-label="刷新"
    >
      <svg
        className={`${sizeClasses[size]} transition-transform ${isRefreshing ? 'animate-spin' : ''}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
        />
      </svg>
    </button>
  )
}
