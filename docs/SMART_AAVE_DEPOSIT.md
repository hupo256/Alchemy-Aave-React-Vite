# SmartAaveDeposit 组件文档

## 概述

`SmartAaveDeposit` 是一个智能充值组件，能够在充值到 Aave 时自动检测 Supply Cap，如果 USDC 不可用则自动切换到 WETH。

## 核心功能

### 1. Supply Cap 检测

组件会自动检查资产的 Supply Cap 状态：

```typescript
const checkSupplyCap = async (asset: string): Promise<{ canSupply: boolean; reason?: string }> => {
  const reserves = await fetchReservesWithCaps()
  const reserve = reserves.find((r) => r.asset.toLowerCase() === asset.toLowerCase())

  // 检查是否接近或超过 supply cap (留 1% 余量)
  const available = reserve.supplyCap - reserve.totalSupply
  const threshold = reserve.supplyCap / 100n // 1% 余量

  if (available <= threshold) {
    return { canSupply: false, reason: 'Supply Cap 已满' }
  }

  return { canSupply: true }
}
```

### 2. 智能路由选择

根据 Supply Cap 状态自动选择充值路径：

- **USDC 可用**：直接使用 USDC 充值
- **USDC 不可用**：自动切换到 WETH

```typescript
if (usdcCheck.canSupply) {
  // 使用 USDC 充值
  finalTxHash = await depositToAave(smartAccount, smartAccountAddress, USDC_ADDRESS, amountWei, 'USDC')
} else {
  // 切换到 WETH
  addLog(`USDC 不可用: ${usdcCheck.reason}`)
  addLog('切换到 WETH 充值方案...')

  // 检查 WETH Supply Cap
  const wethCheck = await checkSupplyCap(WETH_ADDRESS)
  if (wethCheck.canSupply) {
    finalTxHash = await depositToAave(smartAccount, smartAccountAddress, WETH_ADDRESS, amountWei, 'WETH')
  }
}
```

### 3. 自动 ETH 包装

如果选择 WETH 但余额不足，自动将 ETH 包装为 WETH：

```typescript
const wethBalance = await getWethBalance(smartAccountAddress)

if (wethBalance < amountWei) {
  const neededWeth = amountWei - wethBalance

  // 包装 ETH 到 WETH
  await wrapEthToWeth(smartAccount, neededWeth)
}
```

### 4. 批量操作

使用 Account Abstraction 在一个 UserOperation 中完成授权和充值：

```typescript
const calls = createAaveDepositSupertransaction(tokenAddress, amountWei, smartAccountAddress)

// 授权
const approveCall = calls[0]
const u1 = await sendUserOperation(smartAccount, [{ to: approveCall.to, data: approveCall.data }])
await waitForUserOperation(smartAccount, u1)

// 充值
const depositCall = calls[1]
const userOpHash = await sendUserOperation(smartAccount, [{ to: depositCall.to, data: depositCall.data }])
const txHash = await waitForUserOperation(smartAccount, userOpHash)
```

## 工作流程

```
┌─────────────────────────────────────────┐
│  1. 用户输入充值金额（USDC）            │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  2. 检查 USDC Supply Cap                │
└────────────────┬────────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
        ▼                 ▼
┌──────────────┐  ┌──────────────────────┐
│ USDC 可用    │  │ USDC 不可用          │
└──────┬───────┘  └──────┬───────────────┘
       │                 │
       │                 ▼
       │         ┌──────────────────────┐
       │         │ 检查 WETH Supply Cap │
       │         └──────┬───────────────┘
       │                │
       │                ▼
       │         ┌──────────────────────┐
       │         │ 检查 WETH 余额       │
       │         └──────┬───────────────┘
       │                │
       │         ┌──────┴──────┐
       │         │             │
       │         ▼             ▼
       │  ┌────────────┐  ┌─────────────┐
       │  │ WETH 充足  │  │ WETH 不足   │
       │  └──────┬─────┘  └──────┬──────┘
       │         │               │
       │         │               ▼
       │         │        ┌─────────────┐
       │         │        │ 包装 ETH    │
       │         │        └──────┬──────┘
       │         │               │
       │         └───────┬───────┘
       │                 │
       └────────┬────────┘
                │
                ▼
┌─────────────────────────────────────────┐
│  3. 授权 + 充值到 Aave                  │
└─────────────────────────────────────────┘
```

## 使用方法

### 基础使用

```tsx
import { SmartAaveDeposit } from '@/components/SmartAaveDeposit'

function App() {
  return (
    <div>
      <SmartAaveDeposit />
    </div>
  )
}
```

### 集成到现有应用

```tsx
import { SmartAaveDeposit } from '@/components/SmartAaveDeposit'
import { WalletConnect } from '@/components/WalletConnect'

function DeFiApp() {
  return (
    <div className="container mx-auto p-4">
      {/* 钱包连接 */}
      <WalletConnect />

      {/* 智能充值 */}
      <SmartAaveDeposit />
    </div>
  )
}
```

## 配置要求

### 环境变量

确保在 `.env` 文件中配置以下变量：

```bash
# Alchemy API Key
VITE_ALCHEMY_API_KEY=your_api_key

# Pimlico API Key (可选，用于 Paymaster)
VITE_PIMLICO_API_KEY=your_pimlico_key

# Gas Manager Policy ID (可选，用于 Gas 赞助)
VITE_ALCHEMY_GAS_MANAGER_POLICY_ID=your_policy_id

# WETH 地址 (Sepolia)
VITE_WETH_ADDRESS=0xdd13E55209Fd76AfE204dBda4007C227904f0a81

# Aave Protocol Data Provider (Sepolia)
VITE_AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS=your_data_provider_address
```

### 依赖项

组件依赖以下库：

```json
{
  "dependencies": {
    "@alchemy/aa-core": "^3.x",
    "@alchemy/aa-alchemy": "^3.x",
    "viem": "^2.x",
    "wagmi": "^2.x",
    "@tanstack/react-query": "^5.x"
  }
}
```

## API 参考

### Props

组件不接受任何 props，所有配置通过环境变量和内部状态管理。

### 状态

- `amount`: 充值金额（USDC）
- `isDepositing`: 是否正在充值
- `txHash`: 交易哈希
- `error`: 错误信息
- `statusLog`: 执行日志
- `forceUnsponsored`: 是否强制自付 Gas

### 关键函数

#### `checkSupplyCap(asset: string)`

检查资产的 Supply Cap 是否已满。

**返回值：**

```typescript
{
  canSupply: boolean
  reason?: string
}
```

#### `wrapEthToWeth(smartAccount, amountWei)`

将 ETH 包装为 WETH。

**参数：**

- `smartAccount`: AA 智能账户实例
- `amountWei`: 要包装的 ETH 数量（wei）

#### `depositToAave(smartAccount, smartAccountAddress, tokenAddress, amountWei, tokenSymbol)`

执行充值到 Aave。

**参数：**

- `smartAccount`: AA 智能账户实例
- `smartAccountAddress`: 智能账户地址
- `tokenAddress`: 代币地址
- `amountWei`: 充值金额（wei）
- `tokenSymbol`: 代币符号

**返回值：** 交易哈希

## 错误处理

组件会处理以下错误情况：

1. **Supply Cap 已满**

   ```
   USDC 不可用: Supply Cap 已满 (xxx/xxx USDC)
   切换到 WETH 充值方案...
   ```

2. **余额不足**

   ```
   USDC 余额不足：当前 X USDC，需要 Y USDC
   ```

3. **ETH 不足（用于包装或 Gas）**

   ```
   ETH 余额不足：当前 X ETH，需要 Y ETH (Z 用于包装 + W 用于 gas)
   ```

4. **两种资产都不可用**
   ```
   WETH 也不可用: Supply Cap 已满。请稍后再试或联系管理员。
   ```

## 示例场景

### 场景 1: USDC 正常充值

```
用户输入: 10 USDC
↓
检查 USDC Supply Cap: ✅ 可用
↓
使用 10 USDC 充值
↓
成功
```

### 场景 2: USDC 满额，切换 WETH

```
用户输入: 10 USDC
↓
检查 USDC Supply Cap: ❌ 已满
↓
切换到 WETH
↓
检查 WETH Supply Cap: ✅ 可用
↓
WETH 余额: 0.001 ETH (不足 0.003 ETH)
↓
包装 0.002 ETH → WETH
↓
使用 0.003 WETH 充值
↓
成功
```

### 场景 3: 完全自动化流程

```
用户输入: 100 USDC
↓
检查 USDC: ❌ Supply Cap 99%
↓
切换 WETH: ✅ 可用
↓
WETH 余额: 0 ETH
ETH 余额: 0.05 ETH ✅
↓
包装 0.03 ETH → WETH (自动)
↓
授权 WETH → Aave Pool (自动)
↓
充值 0.03 WETH → Aave (自动)
↓
成功！显示交易哈希
```

## 技术细节

### Supply Cap 检测逻辑

Supply Cap 检测通过查询 Aave Protocol Data Provider 实现：

```typescript
// 获取 reserve 的 supply cap
const caps = await dataProvider.getReserveCaps(asset)
const supplyCap = caps[1] * 10 ** decimals

// 获取当前总供应量
const totalSupply = await aToken.totalSupply()

// 计算可用余量（保留 1% 安全余量）
const available = supplyCap - totalSupply
const threshold = supplyCap / 100n

// 判断是否可以充值
if (available <= threshold) {
  return { canSupply: false }
}
```

### USDC 到 ETH 换算

**注意：** 当前实现使用简化的固定比例（1 USDC ≈ 0.0003 ETH），仅用于演示。

**生产环境建议：**

- 使用 Chainlink Price Feed 获取实时价格
- 使用 Uniswap/Aave 的价格 Oracle
- 添加滑点保护

示例（使用 Chainlink）：

```typescript
// 使用 Chainlink Price Feed 获取 ETH/USD 价格
const priceFeed = new ethers.Contract(PRICE_FEED_ADDRESS, PRICE_FEED_ABI, provider)
const { answer } = await priceFeed.latestRoundData()
const ethPrice = answer / 1e8 // ETH price in USD

// 计算等值的 ETH 数量
const usdcAmount = parseFloat(amount)
const ethAmount = usdcAmount / ethPrice
```

### Gas 优化

组件使用 Account Abstraction 批量操作来减少 Gas 成本：

1. **单次充值**（已授权）：1 个 UserOperation
2. **首次充值**（需授权）：2 个 UserOperations（分别授权和充值）
3. **WETH 包装 + 充值**：2 个 UserOperations

### 安全考虑

1. **Supply Cap 余量**：预留 1% 安全余量避免临界竞争
2. **余额检查**：充值前验证所有需要的余额
3. **错误回退**：每个操作都有错误处理和友好提示
4. **状态日志**：详细记录每一步操作，便于调试

## 扩展建议

### 1. 支持更多资产

```typescript
const SUPPORTED_ASSETS = [
  { symbol: 'USDC', address: USDC_ADDRESS, decimals: 6 },
  { symbol: 'WETH', address: WETH_ADDRESS, decimals: 18 },
  { symbol: 'DAI', address: DAI_ADDRESS, decimals: 18 },
  { symbol: 'LINK', address: LINK_ADDRESS, decimals: 18 },
]

// 按优先级尝试每个资产
for (const asset of SUPPORTED_ASSETS) {
  const check = await checkSupplyCap(asset.address)
  if (check.canSupply) {
    return await depositToAave(smartAccount, smartAccountAddress, asset.address, amountWei, asset.symbol)
  }
}
```

### 2. 价格 Oracle 集成

```typescript
import { useChainlinkPrice } from '@/hooks/useChainlinkPrice'

const { data: ethPrice } = useChainlinkPrice('ETH/USD')
const { data: usdcPrice } = useChainlinkPrice('USDC/USD')

const ethAmount = (usdcAmount * usdcPrice) / ethPrice
```

### 3. 滑点保护

```typescript
const slippage = 0.01 // 1% 滑点
const minAmount = (amountWei * (1n - BigInt(Math.floor(slippage * 100)))) / 100n
```

### 4. 通知系统

```typescript
import { toast } from 'react-hot-toast'

addLog('检查 USDC Supply Cap...')
toast.loading('检查 USDC Supply Cap...')

if (!usdcCheck.canSupply) {
  toast.error('USDC Supply Cap 已满')
  toast.info('切换到 WETH...')
}
```

## 测试

### 单元测试示例

```typescript
import { describe, it, expect } from 'vitest'
import { checkSupplyCap } from './SmartAaveDeposit'

describe('SmartAaveDeposit', () => {
  it('should detect full supply cap', async () => {
    const result = await checkSupplyCap(USDC_ADDRESS)
    expect(result.canSupply).toBe(false)
  })

  it('should switch to WETH when USDC is full', async () => {
    // ... test implementation
  })
})
```

## 许可证

MIT

## 贡献

欢迎提交 PR 和 Issue！
