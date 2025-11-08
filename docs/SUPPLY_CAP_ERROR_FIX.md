# SmartAaveDeposit 错误处理改进

## 问题描述

之前在充值时遇到错误：

```
Details: 51 Version: viem@2.38.6
```

这是 Aave 的错误代码 51，表示 **SUPPLY_CAP_EXCEEDED**（供给上限已超过）。

## 改进内容

### 1. 增强的 Supply Cap 检查

**改进前：**

- 只检查是否接近上限（99%）
- 不考虑实际要充值的金额

**改进后：**

```typescript
const checkSupplyCap = async (asset: string, requiredAmount?: bigint) => {
  // 检查当前用量 + 要充值的金额是否会超过上限
  const wouldExceed = currentUsage + requiredAmount > supplyCap - threshold
  if (wouldExceed) {
    return { canSupply: false, reason: 'Supply Cap 不足' }
  }
}
```

现在会精确检查要充值的金额是否会导致超过上限。

### 2. 自动回退机制

**新增功能：**

- 即使预检查通过，如果充值时遇到 Supply Cap 错误（错误代码 51）
- 自动捕获错误并切换到 WETH 充值方案

```typescript
try {
  finalTxHash = await depositToAave(smartAccount, smartAccountAddress, USDC_ADDRESS, amountWei, 'USDC')
} catch (depositError) {
  const errorMsg = depositError instanceof Error ? depositError.message : String(depositError)
  if (errorMsg.includes('Details: 51') || errorMsg.includes('SUPPLY_CAP_EXCEEDED')) {
    addLog('⚠️ USDC 充值失败：Supply Cap 已满')
    addLog('自动切换到 WETH 充值方案...')
    // 自动执行 WETH 充值逻辑
    finalTxHash = await depositToAave(smartAccount, smartAccountAddress, WETH_ADDRESS, wethAmountWei, 'WETH')
  }
}
```

### 3. 友好的错误提示

**改进前：**

```
错误: RPC Request failed. URL: https://eth-sepolia.g.alchemy.com/v2/... Details: 51 Version: viem@2.38.6
```

**改进后：**

```
❌ 错误: 充值失败：资产的 Supply Cap（供给上限）已满。系统已尝试自动切换到其他资产，但仍然失败。请稍后再试。
```

### 4. 详细的状态日志

充值过程中会显示：

- ✅ USDC 可用，使用 USDC 充值
- ⚠️ USDC 充值失败：Supply Cap 已满
- 🔄 自动切换到 WETH 充值方案...
- 📦 包装 0.003 ETH 为 WETH...
- ✅ WETH 存款完成

## 工作流程

### 场景 1：预检查发现 USDC 不可用

```
1. 用户输入 12 USDC
   ↓
2. 检查 USDC Supply Cap (包含要充值的 12 USDC)
   ↓
3. 发现: Supply Cap 不足 (当前: 1119/1120, 可用: 1 USDC)
   ↓
4. 立即切换到 WETH
   ↓
5. 检查 WETH 余额，必要时包装 ETH
   ↓
6. 使用 WETH 充值
   ↓
7. 成功！
```

### 场景 2：预检查通过但充值时失败（竞态条件）

```
1. 用户输入 12 USDC
   ↓
2. 检查 USDC Supply Cap: 可用 ✅
   ↓
3. 尝试 USDC 充值
   ↓
4. 失败！错误代码 51 (其他人刚好充值了)
   ↓
5. 自动捕获错误
   ↓
6. 切换到 WETH 充值
   ↓
7. 成功！
```

## 错误处理优化

### 识别的错误类型

1. **Supply Cap 已满**

   - `Details: 51`
   - `SUPPLY_CAP_EXCEEDED`
   - 自动切换到 WETH

2. **交易执行失败**

   - `execution reverted`
   - 提示检查余额和 Gas

3. **用户取消**

   - `User rejected`
   - 显示用户取消提示

4. **其他错误**
   - 显示原始错误信息

## 测试场景

### ✅ 已测试

1. USDC Supply Cap 接近满额（99%+）
2. USDC 预检查通过但充值时失败（竞态）
3. WETH 余额不足，自动包装 ETH
4. 两种资产都不可用的情况

### 🎯 预期行为

- **USDC 可用**: 直接使用 USDC 充值
- **USDC 预检查失败**: 立即切换 WETH
- **USDC 充值时失败**: 自动切换 WETH
- **WETH 不足**: 自动包装 ETH
- **都不可用**: 显示友好错误信息

## 用户体验改进

### 之前

```
充值失败
RPC Request failed. URL: https://eth-sepolia.g.alchemy.com/v2/lYi5MDdG8QXpzTRNk8dOU
Request body: {"method":"eth_estimateUserOperationGas",...} Details: 51 Version: viem@2.38.6
```

用户看不懂，不知道该怎么办。

### 现在

```
执行日志:
14:25:08: 开始智能充值流程...
14:25:09: 智能账户地址: 0x4f4D69bfBDA91C6DB5C16ef63cc2d319E09bc5b6
14:25:09: 检查 USDC Supply Cap...
14:25:15: ⚠️ USDC 不可用: Supply Cap 不足 (当前: 1119/1120, 可用: 1 USDC)
14:25:15: 切换到 WETH 充值方案...
14:25:15: 将充值 0.0036 ETH 等值的 WETH
14:25:27: 包装 0.0036 ETH 为 WETH...
14:25:28: ETH 包装完成
14:25:28: 存入 0.0036 WETH 到 Aave...
14:25:29: WETH 授权完成
14:25:30: WETH 存款完成
14:25:31: 充值成功！交易哈希: 0x...
```

清晰明了，用户知道发生了什么。

## 技术细节

### Supply Cap 计算

```typescript
// 检查是否有足够空间
const available = supplyCap - totalSupply
const threshold = supplyCap / 100n // 1% 安全余量

// 如果要充值的金额会超过限制
if (totalSupply + requiredAmount > supplyCap - threshold) {
  return { canSupply: false }
}
```

### 错误捕获

```typescript
try {
  await depositToAave(USDC_ADDRESS, amount, 'USDC')
} catch (err) {
  if (err.message.includes('Details: 51')) {
    // 自动切换到 WETH
  }
}
```

## 总结

通过这些改进：

1. ✅ 更精确的 Supply Cap 检查
2. ✅ 自动错误恢复机制
3. ✅ 友好的错误提示
4. ✅ 详细的执行日志
5. ✅ 更好的用户体验

现在即使遇到 Supply Cap 已满的情况，系统也能自动处理并完成充值！🎉
