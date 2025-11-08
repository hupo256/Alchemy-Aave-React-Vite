# SmartAaveDeposit 快速开始指南

## 概述

`SmartAaveDeposit` 组件实现了智能充值功能：

- ✅ 自动检测 USDC Supply Cap
- ✅ 如果 USDC 不可用，自动切换到 WETH
- ✅ 自动将 ETH 包装为 WETH（如需要）
- ✅ 使用 Account Abstraction 批量操作

## 快速开始

### 1. 导入组件

```tsx
import { SmartAaveDeposit } from '@/components/SmartAaveDeposit'
```

### 2. 在你的应用中使用

```tsx
function App() {
  return (
    <div>
      <SmartAaveDeposit />
    </div>
  )
}
```

就这么简单！组件会自动处理所有的逻辑。

## 工作原理

### 第一步：检查 USDC Supply Cap

组件会查询 Aave Protocol Data Provider，获取 USDC 的供给上限（Supply Cap）和当前总供应量（Total Supply）。

```typescript
const reserves = await fetchReservesWithCaps()
const usdcReserve = reserves.find((r) => r.asset === USDC_ADDRESS)

// 如果已用量 >= 99%，认为已满
if (usdcReserve.totalSupply >= (usdcReserve.supplyCap * 99n) / 100n) {
  // Supply Cap 已满，切换方案
}
```

### 第二步：智能决策

**情况 A：USDC 可用**

```
用户输入 10 USDC
  ↓
检查 USDC Supply Cap: ✅ 充足
  ↓
直接使用 USDC 充值
  ↓
完成！
```

**情况 B：USDC 不可用，切换 WETH**

```
用户输入 10 USDC
  ↓
检查 USDC Supply Cap: ❌ 已满
  ↓
切换到 WETH 方案
  ↓
检查 WETH Supply Cap: ✅ 可用
  ↓
检查 WETH 余额
  ↓
如果不足：包装 ETH → WETH
  ↓
使用 WETH 充值
  ↓
完成！
```

## 实际例子

### 例子 1：正常 USDC 充值

```
用户操作：输入 "10" 并点击"智能充值"

执行日志：
10:30:15: 开始智能充值流程...
10:30:16: 智能账户地址: 0xABC...
10:30:17: 检查 USDC Supply Cap...
10:30:18: USDC 可用，使用 USDC 充值
10:30:19: 存入 10 USDC 到 Aave...
10:30:20: USDC 授权完成
10:30:22: USDC 存款完成
10:30:23: 充值成功！交易哈希: 0x123...
```

### 例子 2：USDC 满额，自动切换 WETH

```
用户操作：输入 "100" 并点击"智能充值"

执行日志：
10:35:10: 开始智能充值流程...
10:35:11: 智能账户地址: 0xABC...
10:35:12: 检查 USDC Supply Cap...
10:35:13: USDC 不可用: Supply Cap 已满 (999,500/1,000,000 USDC)
10:35:14: 切换到 WETH 充值方案...
10:35:15: 将充值 0.03 ETH 等值的 WETH
10:35:16: 当前 WETH 余额: 0.01 WETH
10:35:17: 需要额外 0.02 WETH
10:35:18: 包装 0.02 ETH 为 WETH...
10:35:20: ETH 包装完成
10:35:21: 存入 0.03 WETH 到 Aave...
10:35:22: WETH 授权完成
10:35:24: WETH 存款完成
10:35:25: 充值成功！交易哈希: 0x456...
```

## 配置

### 环境变量

在 `.env` 文件中添加：

```bash
# 必需
VITE_ALCHEMY_API_KEY=your_api_key

# 可选（用于 Gas 赞助）
VITE_ALCHEMY_GAS_MANAGER_POLICY_ID=your_policy_id
VITE_PIMLICO_API_KEY=your_pimlico_key

# WETH 地址 (Sepolia)
VITE_WETH_ADDRESS=0xdd13E55209Fd76AfE204dBda4007C227904f0a81

# Data Provider 地址
VITE_AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS=your_data_provider
```

### Gas 设置

组件支持两种 Gas 支付方式：

**1. Paymaster（推荐）**

- 用户无需持有 ETH
- 由 Gas Manager Policy 赞助

```tsx
// 在组件中取消勾选"强制自付 Gas"
```

**2. 自付 Gas**

- 智能账户需要持有至少 0.002 ETH
- 用于支付交易费用

```tsx
// 在组件中勾选"强制自付 Gas"
```

## 常见问题

### Q: 为什么需要切换到 WETH？

A: Aave 对每个资产都有 Supply Cap（供给上限），当某个资产的存款量接近上限时，协议会拒绝新的存款。通过自动切换到其他资产，可以确保充值顺利完成。

### Q: USDC 到 ETH 的换算比例是多少？

A: 当前版本使用简化的固定比例（1 USDC ≈ 0.0003 ETH）仅用于演示。生产环境应该使用 Chainlink Price Feed 或其他 Oracle 获取实时价格。

### Q: 为什么需要包装 ETH？

A: Aave 不直接支持原生 ETH，需要先将 ETH 包装成 ERC20 代币（WETH）才能存入。组件会自动完成这个过程。

### Q: 如何知道当前用哪个资产充值？

A: 组件会在"执行日志"中显示详细的步骤，包括：

- 检查哪个资产的 Supply Cap
- 是否切换资产
- 是否需要包装 ETH
- 最终使用哪个资产充值

### Q: 如果两个资产都满了怎么办？

A: 组件会显示错误信息："WETH 也不可用: Supply Cap 已满。请稍后再试或联系管理员。"

此时需要等待其他用户提取资产，或者使用其他 Aave 市场。

### Q: 充值失败了怎么办？

A: 查看错误信息，常见原因：

- 余额不足（USDC/ETH/WETH）
- Gas 费用不足（如果自付 Gas）
- Supply Cap 已满
- 网络问题

可以：

1. 查看"执行日志"定位问题
2. 检查智能账户余额
3. 启用 Paymaster 避免 Gas 问题
4. 稍后重试

## 技术细节

### Supply Cap 检测

```typescript
// 获取所有 reserves 信息
const reserves = await fetchReservesWithCaps()

// 找到目标资产
const reserve = reserves.find((r) => r.asset.toLowerCase() === asset.toLowerCase())

// 计算可用量（保留 1% 安全余量）
const available = reserve.supplyCap - reserve.totalSupply
const threshold = reserve.supplyCap / 100n

// 判断是否可以存入
if (available <= threshold) {
  return { canSupply: false, reason: 'Supply Cap 已满' }
}

return { canSupply: true }
```

### 批量操作

使用 Account Abstraction 的批量调用功能：

```typescript
// 构建批量调用
const calls = [
  // 授权
  { to: USDC_ADDRESS, data: approveData },
  // 存款
  { to: AAVE_POOL_ADDRESS, data: depositData },
]

// 一次性发送
const userOpHash = await sendUserOperation(smartAccount, calls)
```

### 错误处理

所有错误都会被捕获并显示友好的错误信息：

```typescript
try {
  // 执行充值
} catch (err) {
  const errorMessage = err instanceof Error ? err.message : String(err)
  setError(errorMessage)
  addLog(`错误: ${errorMessage}`)
}
```

## 下一步

- 查看完整文档：`docs/SMART_AAVE_DEPOSIT.md`
- 查看示例代码：`src/examples/SmartAaveDepositExample.tsx`
- 了解 Account Abstraction：`docs/AA_GUIDE.md`
- 了解 Aave 集成：`docs/AAVE_INTEGRATION.md`

## 支持

如有问题，请：

1. 查看执行日志
2. 检查 Console 输出
3. 提交 Issue

Happy coding! 🚀
