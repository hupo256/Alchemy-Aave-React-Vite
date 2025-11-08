# Paymaster 工作原理说明

## 概述

Alchemy Paymaster (Gas Manager) 允许应用为用户支付 Gas 费用，实现无 Gas 交易体验。

## 当前配置

- **Policy ID**: `6ec1e10e-c4ce-456c-9124-33347f4f22db`
- **网络**: Sepolia Testnet
- **配置位置**: `.env` 文件中的 `VITE_ALCHEMY_GAS_MANAGER_POLICY_ID`

## 工作流程

### 1. 初始化智能账户

```typescript
const client = await createModularAccountAlchemyClient({
  apiKey: ALCHEMY_API_KEY,
  chain: sepolia,
  signer,
  gasManagerConfig: { policyId: ALCHEMY_GAS_MANAGER_POLICY_ID },
})
```

### 2. 发送交易

```typescript
// 用户发起交易（如：充值 LINK 到 Aave）
const result = await client.sendUserOperation({
  uo: [
    { target: LINK_ADDRESS, data: approveData }, // 授权
    { target: AAVE_POOL, data: depositData }, // 充值
  ],
})
```

### 3. Paymaster 处理流程

1. **构建 UserOperation**

   - Alchemy SDK 自动构建 UserOperation
   - 包含调用数据、nonce、签名等

2. **请求 Gas 赞助**

   - SDK 调用 `alchemy_requestGasAndPaymasterAndData` API
   - 传入 policyId 和 UserOperation

3. **Paymaster 验证**

   - ✅ 检查 Policy 是否有效
   - ✅ 检查 Gas 预算是否充足
   - ✅ **模拟执行交易**（重要！）
   - ✅ 检查目标合约和方法是否在白名单

4. **模拟执行**

   ```
   Paymaster 会在本地节点模拟执行交易：
   - 如果模拟成功 → 返回 paymasterAndData → 赞助 Gas
   - 如果模拟失败 → 返回错误码 → 拒绝赞助
   ```

5. **返回结果**

   - **成功**: 返回 `paymasterAndData` (Paymaster 签名)
   - **失败**: 返回错误，如 `{"code":-32521,"message":"51"}`

6. **提交交易**
   - UserOperation 被提交到链上
   - Paymaster 合约支付 Gas 费用
   - 交易执行完成

## 为什么 USDC/DAI 失败但 LINK 成功？

### Supply Cap 限制

Aave 协议对每个资产设置了 Supply Cap（最大供给量）以控制风险。

**当前状态（Sepolia）：**

- ❌ **USDC Supply Cap**: 已满（100% 使用率）
- ❌ **DAI Supply Cap**: 已满（100% 使用率）
- ✅ **LINK Supply Cap**: 未满（有空间）

### Paymaster 的行为

1. **充值 USDC/DAI 时：**

   ```
   用户请求 → Paymaster 模拟执行 → 触发 Supply Cap 错误 (51)
   → Paymaster 拒绝赞助 → 返回 error 51
   ```

2. **充值 LINK 时：**
   ```
   用户请求 → Paymaster 模拟执行 → 执行成功
   → Paymaster 赞助 Gas → 交易成功
   ```

### 这是正确的行为

Paymaster 拒绝为注定失败的交易付费，这样可以：

- ✅ 保护 Paymaster 的 Gas 预算
- ✅ 避免浪费链上资源
- ✅ 提前告知用户交易会失败

## 错误代码说明

### Error Code 51 (SUPPLY_CAP_EXCEEDED)

```json
{
  "code": -32521,
  "message": "51"
}
```

**含义**: Aave 协议返回的 Supply Cap 超限错误

**Solidity 中的对应代码**:

```solidity
// Aave V3 ValidationLogic.sol
require(
  vars.supplyCap == 0 ||
  (vars.totalSupply + amount) <= vars.supplyCap * (10 ** vars.decimals),
  Errors.SUPPLY_CAP_EXCEEDED  // Error code 51
);
```

## 调试 Paymaster

### 1. 检查 Policy 状态

访问 Alchemy Dashboard：

```
https://dashboard.alchemy.com/gas-manager/policy/{policyId}
```

检查：

- Policy 是否启用
- Gas 预算是否充足
- 支出历史记录

### 2. 查看交易日志

浏览器 DevTools → Network → 筛选 "alchemy_requestGasAndPaymasterAndData"

**成功响应**:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "paymasterAndData": "0xc03aac639bb21233e0139381970328db8bceeb67...",
    "maxFeePerGas": "0x...",
    "maxPriorityFeePerGas": "0x..."
  }
}
```

**失败响应**:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32521,
    "message": "51"
  }
}
```

### 3. 测试不同代币

| 代币 | Supply Cap 状态 | Paymaster 结果      |
| ---- | --------------- | ------------------- |
| USDC | ❌ 已满         | 拒绝赞助 (error 51) |
| DAI  | ❌ 已满         | 拒绝赞助 (error 51) |
| LINK | ✅ 未满         | 正常赞助 ✅         |

## 替代方案

### 方案 1：使用 LINK 充值（推荐）

LINK 的 Supply Cap 还有空间，可以正常使用 Paymaster。

### 方案 2：自付 Gas 模式

如果必须使用 USDC/DAI，可以禁用 Paymaster：

```typescript
const client = await createModularAccountAlchemyClient({
  apiKey: ALCHEMY_API_KEY,
  chain: sepolia,
  signer,
  gasManagerConfig: undefined, // 不使用 Paymaster
})
```

但需要确保智能账户有足够的 ETH 支付 Gas。

### 方案 3：等待 Supply Cap 增加

联系 Aave 团队或等待其他用户提取资金，释放 Supply Cap 空间。

## 最佳实践

### 1. Supply Cap 检查

在发送交易前检查 Supply Cap：

```typescript
const reserves = await fetchReservesWithCaps()
const usdcReserve = reserves.find((r) => r.asset === USDC_ADDRESS)
const available = usdcReserve.supplyCap - usdcReserve.totalSupply
```

### 2. 优雅降级

如果 Paymaster 失败，自动切换到自付 Gas：

```typescript
try {
  // 尝试使用 Paymaster
  await depositWithPaymaster()
} catch (error) {
  if (error.code === -32521) {
    // Supply Cap 满，切换代币或自付 Gas
    await depositWithoutPaymaster()
  }
}
```

### 3. 用户提示

明确告知用户 Paymaster 的状态：

- ✅ "使用 Paymaster 免 Gas 费用"
- ⚠️ "Supply Cap 已满，无法使用 Paymaster"
- 💡 "建议切换到 LINK 代币"

## 总结

- ✅ 当前 Paymaster 配置**完全正确**
- ✅ LINK 充值成功证明 Paymaster **正常工作**
- ✅ USDC/DAI 失败是因为 **Aave Supply Cap 限制**，不是 Paymaster 问题
- ✅ Paymaster 拒绝为失败交易付费是**正确的保护机制**

继续使用 LINK 充值即可享受免 Gas 的体验！
