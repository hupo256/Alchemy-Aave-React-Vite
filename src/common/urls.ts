// 常用 URL 生成器
export const ETHERSCAN_BASE = 'https://sepolia.etherscan.io'

export function etherscanTx(txHash: string) {
  return `${ETHERSCAN_BASE}/tx/${txHash}`
}

export function etherscanAddress(addr: string) {
  return `${ETHERSCAN_BASE}/address/${addr}`
}
