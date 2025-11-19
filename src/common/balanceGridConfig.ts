/**
 * 余额网格配置
 * 用于统一管理 EOA 和 AA 余额网格的资产列表
 */

export type BalanceAssetType = 'ETH' | 'WETH' | 'DAI' | 'USDC' | 'LINK' | 'aWETH' | 'aDAI' | 'aUSDC' | 'aLINK'

export interface BalanceAssetConfig {
  /** 资产标识符 */
  id: BalanceAssetType
  /** 显示标签 */
  label: string
  /** 小数位数 */
  decimals: number
}

/**
 * EOA 余额网格资产配置
 */
export const EOA_BALANCE_ASSETS: BalanceAssetConfig[] = [
  { id: 'ETH', label: 'ETH', decimals: 18 },
  { id: 'WETH', label: 'WETH', decimals: 18 },
  { id: 'DAI', label: 'DAI', decimals: 18 },
  { id: 'USDC', label: 'USDC', decimals: 6 },
  { id: 'LINK', label: 'LINK', decimals: 18 },
]

/**
 * AA 余额网格资产配置
 * 包括基础资产和 Aave aToken
 */
export const AA_BALANCE_ASSETS: BalanceAssetConfig[] = [
  { id: 'ETH', label: 'ETH', decimals: 18 },
  { id: 'WETH', label: 'WETH', decimals: 18 },
  { id: 'DAI', label: 'DAI', decimals: 18 },
  { id: 'USDC', label: 'USDC', decimals: 6 },
  { id: 'LINK', label: 'LINK', decimals: 18 },
  { id: 'aWETH', label: 'aWETH', decimals: 18 },
  { id: 'aDAI', label: 'aDAI', decimals: 18 },
  { id: 'aUSDC', label: 'aUSDC', decimals: 6 },
  { id: 'aLINK', label: 'aLINK', decimals: 18 },
]

