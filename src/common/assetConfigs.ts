/**
 * 统一资产配置数据
 * 用于全站统一的资产列表、余额网格、资产选择器等场景
 */

import { ASSET_CONFIG } from '@/config/assets'
import type { SupportedToken } from '@/config/assets'

/**
 * 基础资产列表（用于充值、借贷等操作）
 */
export const BASE_ASSETS: SupportedToken[] = ['USDC', 'DAI', 'LINK', 'ETH']

/**
 * 充值支持的资产列表
 */
export const DEPOSIT_ASSETS: SupportedToken[] = ['USDC', 'DAI', 'LINK', 'ETH']

/**
 * 借贷支持的资产列表
 */
export const BORROW_ASSETS: SupportedToken[] = ['USDC', 'DAI', 'LINK', 'WETH']

/**
 * 还款支持的资产列表
 */
export const REPAY_ASSETS: SupportedToken[] = ['USDC', 'DAI', 'LINK', 'WETH']

/**
 * 提现支持的资产列表（aToken）
 */
export const WITHDRAW_ASSETS: SupportedToken[] = ['USDC', 'DAI', 'LINK', 'WETH']

/**
 * 钱包资产列表（用于 Assets 页面）
 */
export const WALLET_ASSETS: SupportedToken[] = ['USDC', 'DAI', 'LINK', 'ETH']

/**
 * Aave 头寸资产列表（用于 Assets 页面）
 */
export const AAVE_POSITION_ASSETS: SupportedToken[] = ['LINK', 'WETH', 'DAI', 'USDC']

/**
 * 获取资产的基础配置（用于余额网格、资产选择器等）
 */
export function getAssetBaseConfig(token: SupportedToken) {
  const config = ASSET_CONFIG[token]
  return {
    id: config.id,
    label: config.symbol,
    symbol: config.symbol,
    name: config.name,
    decimals: config.decimals,
    address: config.address,
    bgGradient: config.bgGradient,
    estimatedPrice: config.estimatedPrice,
  }
}

/**
 * 获取充值页面的余额网格资产配置
 */
export function getDepositBalanceGridAssets(balances: {
  usdc?: bigint | null
  dai?: bigint | null
  link?: bigint | null
  eth?: bigint | null
}) {
  return DEPOSIT_ASSETS.map((token) => {
    const config = getAssetBaseConfig(token)
    let balance = 0n
    if (token === 'USDC') balance = balances.usdc ?? 0n
    else if (token === 'DAI') balance = balances.dai ?? 0n
    else if (token === 'LINK') balance = balances.link ?? 0n
    else if (token === 'ETH') balance = balances.eth ?? 0n

    return {
      id: config.id,
      label: config.label,
      decimals: config.decimals,
      balance,
      description: config.name,
    }
  })
}

/**
 * 获取资产选择器的资产配置（用于 Borrow、Repay、Withdraw）
 */
export function getAssetSelectorConfig(
  tokens: SupportedToken[],
  balances?: Record<string, bigint | null | undefined>,
  debts?: Record<string, bigint | null | undefined>
) {
  return tokens.map((token) => {
    const config = getAssetBaseConfig(token)
    // 从 assetsMeta 获取 bgColor
    const bgColorMap: Record<SupportedToken, string> = {
      USDC: 'bg-blue-100',
      DAI: 'bg-yellow-100',
      LINK: 'bg-blue-200',
      WETH: 'bg-purple-100',
      ETH: 'bg-purple-100',
    }

    // 处理 token 到 key 的映射
    const balanceKey = token === 'WETH' ? 'weth' : token.toLowerCase()
    const debtKey = token === 'WETH' ? 'weth' : token.toLowerCase()

    return {
      id: config.id,
      label: token === 'WETH' && tokens.includes('WETH') ? 'WETH' : config.label,
      balance: balances?.[balanceKey] ?? null,
      debt: debts?.[debtKey] ?? null,
      decimals: config.decimals,
      bgColor: bgColorMap[token],
    }
  })
}

/**
 * 获取钱包资产配置（用于 Assets 页面）
 */
export function getWalletAssetsConfig(balances: { usdc?: bigint | null; dai?: bigint | null; link?: bigint | null; eth?: bigint | null }) {
  return WALLET_ASSETS.map((token) => {
    const config = getAssetBaseConfig(token)
    let balance = null
    if (token === 'USDC') balance = balances.usdc ?? null
    else if (token === 'DAI') balance = balances.dai ?? null
    else if (token === 'LINK') balance = balances.link ?? null
    else if (token === 'ETH') balance = balances.eth ?? null

    return {
      symbol: config.symbol,
      name: config.name,
      balance,
      decimals: config.decimals,
      bgGradient: config.bgGradient,
      textColor:
        token === 'USDC' ? 'text-blue-700' : token === 'DAI' ? 'text-yellow-700' : token === 'LINK' ? 'text-indigo-700' : 'text-purple-700',
    }
  })
}

/**
 * 获取 Aave 头寸配置（用于 Assets 页面）
 */
export function getAavePositionsConfig(balances: {
  aLink?: bigint | null
  aWeth?: bigint | null
  aDai?: bigint | null
  aUsdc?: bigint | null
}) {
  return AAVE_POSITION_ASSETS.map((token) => {
    const config = getAssetBaseConfig(token)
    const aSymbol = `a${config.symbol}`
    let balance = null
    if (token === 'LINK') balance = balances.aLink ?? null
    else if (token === 'WETH') balance = balances.aWeth ?? null
    else if (token === 'DAI') balance = balances.aDai ?? null
    else if (token === 'USDC') balance = balances.aUsdc ?? null

    return {
      symbol: config.symbol,
      aSymbol,
      name: `Supplied ${config.symbol}`,
      balance,
      decimals: config.decimals,
      price: config.estimatedPrice,
      bgGradient: config.bgGradient,
    }
  })
}
