// Aave staging faucet 合约地址与 ABI（Sepolia）
export const AAVE_FAUCET_ADDRESS = '0xC6D021c1b6e6eE0e0b6e6e0e0b6e6e0e0b6e6e0e' // 示例地址，请替换为实际Aave Faucet地址
export const aaveFaucetAbi = [
  {
    inputs: [
      { internalType: 'address', name: 'token', type: 'address' },
      { internalType: 'address', name: 'to', type: 'address' },
    ],
    name: 'mint',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
]
