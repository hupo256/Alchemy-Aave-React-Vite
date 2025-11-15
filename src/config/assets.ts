import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS } from './constants'

/**
 * 支持的代币类型
 */
export type SupportedToken = 'USDC' | 'DAI' | 'LINK' | 'WETH' | 'ETH'

/**
 * 资产元数据接口
 */
export interface AssetMetadata {
  id: SupportedToken
  symbol: string
  name: string
  address: `0x${string}`
  decimals: number
  bgGradient: string
  /** 估算价格（USD） */
  estimatedPrice: number
}

/**
 * 所有支持的资产配置
 */
export const ASSET_CONFIG: Record<SupportedToken, AssetMetadata> = {
  USDC: {
    id: 'USDC',
    symbol: 'USDC',
    name: 'USD Coin',
    address: USDC_ADDRESS as `0x${string}`,
    decimals: 6,
    bgGradient: 'from-blue-400 to-blue-600',
    estimatedPrice: 1,
  },
  DAI: {
    id: 'DAI',
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    address: DAI_ADDRESS as `0x${string}`,
    decimals: 18,
    bgGradient: 'from-yellow-400 to-yellow-600',
    estimatedPrice: 1,
  },
  LINK: {
    id: 'LINK',
    symbol: 'LINK',
    name: 'Chainlink',
    address: LINK_ADDRESS as `0x${string}`,
    decimals: 18,
    bgGradient: 'from-indigo-400 to-indigo-600',
    estimatedPrice: 15,
  },
  WETH: {
    id: 'WETH',
    symbol: 'WETH',
    name: 'Wrapped Ether',
    address: WETH_ADDRESS as `0x${string}`,
    decimals: 18,
    bgGradient: 'from-purple-400 to-purple-600',
    estimatedPrice: 2000,
  },
  ETH: {
    id: 'ETH',
    symbol: 'ETH',
    name: 'Ethereum',
    address: WETH_ADDRESS as `0x${string}`, // ETH will be wrapped to WETH
    decimals: 18,
    bgGradient: 'from-purple-400 to-purple-600',
    estimatedPrice: 2000,
  },
}

/**
 * 获取资产地址
 */
export function getAssetAddress(token: SupportedToken): `0x${string}` {
  return ASSET_CONFIG[token].address
}

/**
 * 获取资产小数位
 */
export function getAssetDecimals(token: SupportedToken): number {
  return ASSET_CONFIG[token].decimals
}

/**
 * 获取资产配置
 */
export function getAssetConfig(token: SupportedToken): AssetMetadata {
  return ASSET_CONFIG[token]
}

/**
 * 获取所有支持的代币列表
 */
export function getSupportedTokens(): SupportedToken[] {
  return Object.keys(ASSET_CONFIG) as SupportedToken[]
}
