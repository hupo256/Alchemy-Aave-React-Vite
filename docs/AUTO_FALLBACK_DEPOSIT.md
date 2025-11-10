# 自动回退充值功能

## 功能说明

当充值代币时遇到 **Supply Cap 已满**的错误，系统会自动启动回退方案，将 ETH 转换为 WETH 并充值到 Aave。

## 工作流程

### 正常充值流程

1. 用户选择代币（USDC/DAI/LINK）并输入金额
2. 系统检查代币余额
3. 授权代币给 Aave Pool
4. 将代币充值到 Aave
5. 显示成功消息

### 自动回退流程（当 Supply Cap 满时）

1. 尝试充值原始代币（如 USDC）
2. 检测到 Supply Cap 错误（错误代码 51 或 SUPPLY_CAP_EXCEEDED）
3. **自动触发回退方案**：
   - 计算等值的 WETH 金额
   - 检查 ETH 余额是否充足
   - 将 ETH 转换为 WETH（调用 WETH.deposit()）
   - 授权 WETH 给 Aave Pool
   - 将 WETH 充值到 Aave
4. 显示成功消息，说明已自动切换到 WETH

## 使用方法

### 在组件中使用

```typescript
import { depositWithFallback } from '@/lib/depositWithFallback'

const result = await depositWithFallback({
  eoaAddress: '0x...', // EOA 地址
  smartAccountAddress: '0x...', // 智能账户地址
  tokenAddress: '0x...', // 原始代币地址（如 USDC）
  tokenSymbol: 'USDC', // 代币符号
  amount: '100', // 充值数量
  decimals: 6, // 代币小数位数
  ethBalance: 1000000000000000000n, // ETH 余额（可选）
  onLog: (msg) => console.log(msg), // 日志回调（可选）
})

if (result.success) {
  console.log('充值成功！')
  console.log('交易哈希:', result.txHash)

  if (result.usedFallback) {
    console.log(`已自动切换到 ${result.finalToken}`)
    console.log(`实际充值金额: ${result.finalAmount}`)
  }
}
```

### 返回值

```typescript
interface DepositResult {
  success: boolean // 是否成功
  txHash?: Hash // 交易哈希
  error?: string // 错误信息
  usedFallback?: boolean // 是否使用了回退方案
  finalToken?: string // 最终充值的代币
  finalAmount?: string // 最终充值的数量
}
```

## 错误处理

系统会自动识别以下错误并触发回退：

- `Details: 51`
- `SUPPLY_CAP_EXCEEDED`
- `"message":"51"`
- `supply cap`

如果回退方案也失败，会返回详细的错误信息。

## 注意事项

1. **汇率转换**：当前使用简化的汇率（6 位小数代币按 0.0003 比例转换），实际应用中建议使用价格预言机
2. **ETH 余额**：确保智能账户有足够的 ETH 来转换为 WETH
3. **Gas 费用**：回退方案需要 3 笔交易（WETH deposit + approve + supply），会消耗更多 gas（但有 Paymaster 赞助）
4. **交易顺序**：回退操作是原子性的，要么全部成功，要么全部回滚

## 示例场景

### 场景 1: USDC Supply Cap 满

```
用户操作: 充值 100 USDC
系统检测: USDC Supply Cap 已满
自动回退: 转换 0.03 ETH → WETH 并充值
结果: 成功充值 0.03 WETH
```

### 场景 2: 正常充值

```
用户操作: 充值 15 LINK
系统检测: LINK Supply Cap 正常
正常流程: 授权 + 充值 LINK
结果: 成功充值 15 LINK
```

## API 文档

### `depositWithFallback(options: DepositOptions): Promise<DepositResult>`

智能充值函数，支持自动回退到 WETH。

#### 参数

- `eoaAddress`: EOA（外部拥有账户）地址
- `smartAccountAddress`: 智能账户地址
- `tokenAddress`: 要充值的代币地址
- `tokenSymbol`: 代币符号（用于日志显示）
- `amount`: 充值数量（字符串格式）
- `decimals`: 代币小数位数
- `ethBalance`: ETH 余额（可选，用于检查）
- `onLog`: 日志回调函数（可选）

#### 返回值

Promise<DepositResult> - 包含充值结果的对象

## 测试建议

1. 使用 USDC 测试 Supply Cap 满的场景
2. 确保智能账户有足够的 ETH 和目标代币
3. 检查日志输出，确认回退流程正确执行
4. 验证最终的 aToken 余额
