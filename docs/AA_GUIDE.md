# 账户抽象指南

## 什么是账户抽象（AA）？

账户抽象（ERC-4337）允许用户使用智能合约钱包代替传统的外部拥有账户（EOA）。这实现了：

- **无 Gas 交易**（使用 paymaster）
- **批量交易**（在一次交易中执行多个操作）
- **社交恢复**（无需助记词即可恢复账户）
- **自定义验证逻辑**（例如多签、会话密钥）

## 架构概览

```
┌──────────────┐
│  EOA 所有者  │（你的 MetaMask 钱包）
└──────┬───────┘
       │ 拥有
       ↓
┌──────────────────┐
│   智能账户       │（SimpleAccount 合约）
│   (反事实)       │ - 初始时未部署
└──────┬───────────┘ - 在首次交易时部署
       │
       ↓ 签署 UserOperation
┌──────────────────┐
│     打包器       │（Pimlico）
│                  │ - 批量打包 UserOps
└──────┬───────────┘ - 发送到 EntryPoint
       │
       ↓
┌──────────────────┐
│   EntryPoint     │（ERC-4337 合约）
│   0x5FF1...2789  │ - 验证 UserOp
└──────┬───────────┘ - 执行调用
       │
       ↓
┌──────────────────┐
│    目标合约      │（Aave、Uniswap 等）
└──────────────────┘
```

## 关键概念

### 1. 智能账户（SimpleAccount）

一个智能合约钱包，具有以下特点：

- 由 EOA 所有者控制
- 可以执行任意交易
- 使用反事实部署（部署前地址已知）
- 实现 ERC-4337 接口

**在本项目中：**

```typescript
const smartAccount = await createAASmartAccount(eoaAddress)
const scaAddress = await smartAccount.getAddress()
```

### 2. UserOperation

类似于交易，但专用于智能账户：

```typescript
interface UserOperation {
  sender: Address // 智能账户地址
  nonce: bigint // 防止重放攻击
  initCode: `0x${string}` // 部署账户的代码（如需要）
  callData: `0x${string}` // 实际交易数据
  callGasLimit: bigint // 执行的 Gas 限制
  verificationGasLimit: bigint
  preVerificationGas: bigint
  maxFeePerGas: bigint
  maxPriorityFeePerGas: bigint
  paymasterAndData: `0x${string}` // Paymaster 信息
  signature: `0x${string}` // 所有者签名
}
```

### 3. 打包器

一个服务，负责：

- 从多个用户收集 UserOperation
- 将它们打包成单笔交易
- 发送到 EntryPoint 合约

**在本项目中：** Pimlico 打包器

### 4. EntryPoint

主要的 ERC-4337 合约，负责：

- 验证 UserOperation
- 执行调用
- 处理 gas 支付

**地址：** `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789`

## 在本项目中的工作原理

### 1. 创建智能账户

```typescript
// src/lib/aa.ts
const account = await createLightAccount({
  transport: http(RPC_URL),
  chain: sepolia,
  signer: owner, // 你的 EOA
})
```

这将创建一个 **LightAccount**（Alchemy 的 SimpleAccount 实现）。

### 2. 构建交易调用

```typescript
// src/lib/aave.ts
const calls = [
  {
    to: USDC_ADDRESS,
    data: encodeFunctionData({
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [AAVE_POOL_ADDRESS, amount],
    }),
    value: 0n,
  },
  {
    to: AAVE_POOL_ADDRESS,
    data: encodeFunctionData({
      abi: AAVE_POOL_ABI,
      functionName: 'supply',
      args: [USDC_ADDRESS, amount, smartAccountAddress, 0],
    }),
    value: 0n,
  },
]
```

### 3. 发送 UserOperation

```typescript
// src/lib/aa.ts
const userOpHash = await smartAccountClient.sendUserOperation({
  uo: calls, // 批量调用
})
```

这将：

1. 使用所有调用创建 UserOperation
2. 用 EOA 签名
3. 发送到 Pimlico 打包器
4. 返回 UserOperation 哈希

### 4. 等待交易

```typescript
const txHash = await smartAccountClient.waitForUserOperationTransaction({
  hash: userOpHash,
})
```

这将轮询打包器，直到 UserOp 被打包进区块。

## 超级交易流程

**传统流程（2 笔交易）：**

```
1. 用户授权 USDC → 等待确认
2. 用户存款到 Aave → 等待确认
```

**AA 流程（1 个 UserOperation）：**

```
1. 用户签署一个包含两个调用的 UserOperation
   ├─ 授权 USDC
   └─ 存款到 Aave
   两者原子化执行！
```

## 这种方法的优势

1. **更好的用户体验**：一次签名而非两次
2. **原子性**：要么都成功，要么都失败
3. **Gas 高效**：一个 UserOp 开销而非两笔交易
4. **面向未来**：可以添加 paymaster 实现无 gas 交易

## 代码流程

```
用户点击"存款"
        ↓
createAaveDepositSupertransaction()
├─ 创建授权调用
└─ 创建存款调用
        ↓
sendUserOperation(smartAccount, calls)
├─ 构建 UserOperation
├─ 用 EOA 签名
└─ 发送到 Pimlico
        ↓
waitForUserOperation(smartAccount, userOpHash)
├─ 轮询打包器
└─ 返回交易哈希
        ↓
交易确认！
```

## Gas 和费用

### 谁支付 Gas？

在本项目中：**智能账户支付 gas**（需要 ETH）

选项：

1. **自筹资金**：智能账户拥有 ETH
2. **Paymaster**：第三方支付 gas（此处未实现）

### Gas 计算

```typescript
totalGas = callGasLimit + verificationGasLimit + preVerificationGas
cost = totalGas * maxFeePerGas
```

## 反事实部署

你的智能账户地址是**确定性的**：

- 地址由以下计算：工厂 + 所有者 + Salt
- 部署前地址就已存在
- 在首次交易时自动部署

```typescript
// 地址立即可知
const address = await smartAccount.getAddress()

// 但合约在链上尚不存在
// 它将在你发送首个 UserOp 时部署
```

## 安全考量

1. **所有者安全**：EOA 所有者控制智能账户
2. **签名验证**：EntryPoint 验证 EOA 签名
3. **重放保护**：Nonce 防止重放攻击
4. **Gas 限制**：防止 DoS 攻击

## 高级功能（未实现）

- **Paymaster**：为用户赞助 gas
- **会话密钥**：临时权限
- **多签**：多个所有者
- **社交恢复**：通过守护者恢复账户
- **支出限制**：限制交易金额

## 调试 UserOperation

### 检查 UserOp 状态

```typescript
// 在浏览器控制台中
const receipt = await publicClient.waitForTransactionReceipt({
  hash: userOpHash,
})
console.log(receipt)
```

### 常见问题

1. **Gas 不足**：为智能账户充值 ETH
2. **签名无效**：检查 EOA 是否为正确的所有者
3. **Nonce 不匹配**：等待待处理的 UserOp
4. **调用失败**：检查授权/存款逻辑

## 资源

- [ERC-4337 规范](https://eips.ethereum.org/EIPS/eip-4337)
- [Alchemy AA SDK](https://accountkit.alchemy.com/)
- [Pimlico 文档](https://docs.pimlico.io/)
- [SimpleAccount 源码](https://github.com/eth-infinitism/account-abstraction/blob/develop/contracts/samples/SimpleAccount.sol)

## 下一步

扩展本项目：

1. **添加 Paymaster**：赞助用户 gas 费用
2. **会话密钥**：允许临时权限
3. **更多批处理**：添加兑换、质押等
4. **社交恢复**：实现守护者系统
