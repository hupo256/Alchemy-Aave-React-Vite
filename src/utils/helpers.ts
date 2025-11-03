export function formatAddress(address: string, chars = 4): string {
  if (!address) return ''
  return `${address.substring(0, chars + 2)}...${address.substring(
    address.length - chars
  )}`
}

export function formatAmount(amount: bigint, decimals: number): string {
  const divisor = BigInt(10 ** decimals)
  const whole = amount / divisor
  const remainder = amount % divisor
  const fractional = remainder.toString().padStart(decimals, '0')
  return `${whole}.${fractional}`
}

export function parseAmount(amount: string, decimals: number): bigint {
  const [whole = '0', fractional = '0'] = amount.split('.')
  const paddedFractional = fractional.padEnd(decimals, '0').slice(0, decimals)
  return BigInt(whole) * BigInt(10 ** decimals) + BigInt(paddedFractional)
}

export function shortenTxHash(hash: string): string {
  if (!hash) return ''
  return `${hash.substring(0, 10)}...${hash.substring(hash.length - 8)}`
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
