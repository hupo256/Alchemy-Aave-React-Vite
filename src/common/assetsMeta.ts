// 统一管理全站资产元数据
import { USDC_ADDRESS, DAI_ADDRESS, LINK_ADDRESS, WETH_ADDRESS } from '@/config/constants'

export const ASSETS_META = [
  {
    id: 'USDC',
    label: 'USDC',
    address: USDC_ADDRESS as `0x${string}`,
    decimals: 6,
    iconName: 'DollarIcon' as const,
    bgColor: 'bg-blue-100',
    description: 'USD Coin',
  },
  {
    id: 'DAI',
    label: 'DAI',
    address: DAI_ADDRESS as `0x${string}`,
    decimals: 18,
    iconName: 'CircleIcon' as const,
    bgColor: 'bg-yellow-100',
    description: 'Dai Stablecoin',
  },
  {
    id: 'LINK',
    label: 'LINK',
    address: LINK_ADDRESS as `0x${string}`,
    decimals: 18,
    iconName: 'LinkIcon' as const,
    bgColor: 'bg-blue-200',
    description: 'Chainlink',
  },
  {
    id: 'ETH',
    label: 'ETH',
    address: WETH_ADDRESS as `0x${string}`,
    decimals: 18,
    iconName: 'LightningIcon' as const,
    bgColor: 'bg-purple-100',
    description: 'Ethereum',
  },
]

export type AssetMeta = (typeof ASSETS_META)[number]
