import { sepolia } from 'viem/chains'

export const CHAIN = sepolia

export const ALCHEMY_API_KEY = import.meta.env.VITE_ALCHEMY_API_KEY || ''
export const PIMLICO_API_KEY = import.meta.env.VITE_PIMLICO_API_KEY || ''
export const ALCHEMY_GAS_MANAGER_POLICY_ID = import.meta.env.VITE_ALCHEMY_GAS_MANAGER_POLICY_ID || ''

// SimpleAccount Factory address on Sepolia
export const SIMPLE_ACCOUNT_FACTORY_ADDRESS = '0x9406Cc6185a346906296840746125a0E44976454'

// Aave V3 Sepolia addresses
export const AAVE_V3_POOL_ADDRESS = '0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951'

// USDC underlying used by Aave V3 Sepolia market.
// Updated to match Etherscan Token Contract (faucet-minted USDC):
// https://sepolia.etherscan.io/token/0x94a9d9ac8a22534e3afca9f4e7f2e2cf85d5e4c8
export const USDC_ADDRESS = '0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8'

// 可选：Aave aUSDC（aToken）合约地址（用于展示 aToken 余额）。如果未知可留空。
export const AAVE_AUSDC_ADDRESS = import.meta.env.VITE_AAVE_AUSDC_ADDRESS || ''

// Alternative test assets for Aave V3 Sepolia
export const DAI_ADDRESS = '0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357'
export const LINK_ADDRESS = '0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5'

// Optional: WETH address on current chain (Sepolia). If not provided, user can input in UI.
export const WETH_ADDRESS = (import.meta.env.VITE_WETH_ADDRESS || '0xdd13E55209Fd76AfE204dBda4007C227904f0a81').trim()

// Aave V3 Sepolia aToken addresses (interest-bearing tokens you receive when depositing)
// 来源：Aave V3 Sepolia 官方文档和 Protocol Data Provider
// Pool: 0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951
export const AAVE_ALINK_ADDRESS = '0x3FfAf50D4F4E96eB78f2407c090b72e86eCaed24' // aLINK (Sepolia)
export const AAVE_ADAI_ADDRESS = '0x29598b72eb5CeBd806C5dCD549490FdA35B13cD8' // aDAI
export const AAVE_AWETH_ADDRESS = '0x5b071b590a59395fE4025A0Ccc1FcC931AAc1830' // aWETH
// aUSDC is defined above as AAVE_AUSDC_ADDRESS

// Entry Point v0.6
export const ENTRY_POINT_ADDRESS = '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789'

// Optional: Aave Protocol Data Provider (for reading caps & aToken addresses)
export const AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS = (import.meta.env.VITE_AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS || '').trim()
