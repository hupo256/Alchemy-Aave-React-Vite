# API 参考文档

## 核心函数

### 账户抽象（`src/lib/aa.ts`）

#### `createAASmartAccount`

创建智能账户客户端。

```typescript
async function createAASmartAccount(
  ownerAddress: Address,
  ownerPrivateKey?: `0x${string}`
): Promise<SmartAccountClient>
```

**参数：**

- `ownerAddress`：拥有智能账户的 EOA 地址
- `ownerPrivateKey`：（可选）用于签名的私钥

**返回值：** SmartAccountClient 实例

**示例：**

```typescript
const smartAccount = await createAASmartAccount(
  '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb'
)
```

---

#### `sendUserOperation`

向打包器发送 UserOperation。

```typescript
async function sendUserOperation(
  smartAccountClient: SmartAccountClient,
  calls: Array<{ to: Address; data: `0x${string}`; value?: bigint }>
): Promise<Hash>
```

**参数：**

- `smartAccountClient`：智能账户客户端实例
- `calls`：要执行的交易调用数组

**返回值：** UserOperation 哈希

**示例：**

```typescript
const userOpHash = await sendUserOperation(smartAccount, [
  {
    to: '0x...',
    data: '0x...',
    value: 0n,
  },
])
```

---

#### `waitForUserOperation`

等待 UserOperation 被打包进区块。

```typescript
async function waitForUserOperation(
  smartAccountClient: SmartAccountClient,
  userOpHash: Hash
): Promise<Hash>
```

**参数：**

- `smartAccountClient`：智能账户客户端实例
- `userOpHash`：来自 `sendUserOperation` 的 UserOperation 哈希

**返回值：** 交易哈希

**示例：**

```typescript
const txHash = await waitForUserOperation(smartAccount, userOpHash)
```

---

### Aave 集成（`src/lib/aave.ts`）

#### `createApproveCall`

创建 ERC20 授权交易调用。

```typescript
function createApproveCall(
  tokenAddress: Address,
  spenderAddress: Address,
  amount: bigint
): { to: Address; data: `0x${string}`; value: bigint }
```

**参数：**

- `tokenAddress`：代币合约地址
- `spenderAddress`：被授权的地址
- `amount`：授权金额

**返回值：** 交易调用对象

---

#### `createAaveDepositCall`

创建 Aave V3 存款（supply）交易调用。

```typescript
function createAaveDepositCall(
  tokenAddress: Address,
  amount: bigint,
  onBehalfOf: Address
): { to: Address; data: `0x${string}`; value: bigint }
```

**参数：**

- `tokenAddress`：要存款的代币
- `amount`：存款金额
- `onBehalfOf`：接收 aToken 的地址

**返回值：** 交易调用对象

---

#### `createAaveDepositSupertransaction`

创建授权 + 存款的批量交易。

```typescript
function createAaveDepositSupertransaction(
  tokenAddress: Address,
  amount: bigint,
  smartAccountAddress: Address
): Array<{ to: Address; data: `0x${string}`; value: bigint }>
```

**参数：**

- `tokenAddress`：要存款的代币
- `amount`：存款金额
- `smartAccountAddress`：智能账户地址

**返回值：** 交易调用数组

**示例：**

```typescript
const calls = createAaveDepositSupertransaction(
  USDC_ADDRESS,
  parseUnits('10', 6),
  smartAccountAddress
)
```

---

## 工具函数（`src/utils/helpers.ts`）

#### `formatAddress`

缩短地址以便显示。

```typescript
function formatAddress(address: string, chars = 4): string
```

**示例：**

```typescript
formatAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb')
// 返回："0x74...0bEb"
```

---

#### `formatAmount`

格式化带小数位的 bigint 金额。

```typescript
function formatAmount(amount: bigint, decimals: number): string
```

**示例：**

```typescript
formatAmount(1000000n, 6)
// 返回："1.000000"
```

---

#### `parseAmount`

将字符串金额解析为 bigint。

```typescript
function parseAmount(amount: string, decimals: number): bigint
```

**示例：**

```typescript
parseAmount('10.5', 6)
// 返回：10500000n
```

---

## React Hooks

### Wagmi Hooks

应用使用标准的 Wagmi hooks：

- `useAccount()` - 获取已连接账户信息
- `useConnect()` - 连接钱包
- `useDisconnect()` - 断开钱包连接
- `useBalance()` - 获取账户余额

更多详情请参见 [Wagmi 文档](https://wagmi.sh/react/hooks/useAccount)。

---

### 自定义 Hooks

#### `useAaveHistory`

来源：`src/lib/history.ts`。

```typescript
const {
  data: history = [],
  isFetching,
  refetch,
  dataUpdatedAt,
} = useAaveHistory(smartAccountAddress)
```

- **参数**：`smartAccountAddress?: 0x...`。当地址为空时，hook 返回空数组且不会触发 RPC。
- **返回值**：`ParsedEvent[]` 的 React Query 结果，包含 `type`, `asset`, `amount`, `txHash`, `timestamp`, `status`, `participants` 等字段。
- **特性**：
  - `staleTime = 5min`，禁用窗口聚焦/挂载自动刷新，避免频繁打 RPC。
  - 内置 `LOG_BLOCK_LIMIT = 900`、区块缓存与批量 `eth_getBlockByNumber`，可以绕过 `-32005 Log response size exceeded`。
- **用法**：`/history` 页面结合 `useMemo` 做客户端分页，`refetch()` 用作“刷新数据”按钮；如需更多记录，可在 `history.ts` 中调整 `TARGET_EVENT_COUNT` 和 `MAX_CHUNKS`。

---

## 常量（`src/config/constants.ts`）

```typescript
export const CHAIN = sepolia
export const ALCHEMY_API_KEY: string
export const PIMLICO_API_KEY: string
export const SIMPLE_ACCOUNT_FACTORY_ADDRESS: Address
export const AAVE_V3_POOL_ADDRESS: Address
export const USDC_ADDRESS: Address
export const ENTRY_POINT_ADDRESS: Address
```

---

## 类型定义（`src/types/index.ts`）

### `UserOperation`

```typescript
interface UserOperation {
  sender: Address
  nonce: bigint
  initCode: `0x${string}`
  callData: `0x${string}`
  callGasLimit: bigint
  verificationGasLimit: bigint
  preVerificationGas: bigint
  maxFeePerGas: bigint
  maxPriorityFeePerGas: bigint
  paymasterAndData: `0x${string}`
  signature: `0x${string}`
}
```

### `TransactionCall`

```typescript
interface TransactionCall {
  to: Address
  data: `0x${string}`
  value: bigint
}
```

### `SmartAccountInfo`

```typescript
interface SmartAccountInfo {
  address: Address
  isDeployed: boolean
  balance: bigint
}
```

---

## 合约 ABI

### ERC20（`src/contracts/abis.ts`）

- `approve(address spender, uint256 amount)`
- `balanceOf(address account)`
- `decimals()`
- `symbol()`

### Aave V3 资金池（`src/contracts/abis.ts`）

- `supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode)`
- `withdraw(address asset, uint256 amount, address to)`
- `getUserAccountData(address user)`

---

## 错误处理

所有异步函数都可能抛出错误。请始终使用 try/catch 包装：

```typescript
try {
  const result = await someAsyncFunction()
} catch (error: any) {
  console.error('操作失败：', error)
  // 处理错误
}
```

常见错误：

- `"Insufficient funds for gas"` - 智能账户需要 ETH
- `"User rejected the request"` - 用户在钱包中拒绝
- `"Invalid signature"` - 签名验证失败
- `"Nonce too low"` - UserOp nonce 问题
