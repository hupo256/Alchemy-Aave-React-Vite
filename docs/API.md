# API Reference

## Core Functions

### Account Abstraction (`src/lib/aa.ts`)

#### `createAASmartAccount`

Creates a smart account client.

```typescript
async function createAASmartAccount(
  ownerAddress: Address,
  ownerPrivateKey?: `0x${string}`
): Promise<SmartAccountClient>
```

**Parameters:**

- `ownerAddress`: The EOA address that owns the smart account
- `ownerPrivateKey`: (Optional) Private key for signing

**Returns:** SmartAccountClient instance

**Example:**

```typescript
const smartAccount = await createAASmartAccount(
  '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb'
)
```

---

#### `sendUserOperation`

Sends a UserOperation to the bundler.

```typescript
async function sendUserOperation(
  smartAccountClient: SmartAccountClient,
  calls: Array<{ to: Address; data: `0x${string}`; value?: bigint }>
): Promise<Hash>
```

**Parameters:**

- `smartAccountClient`: Smart account client instance
- `calls`: Array of transaction calls to execute

**Returns:** UserOperation hash

**Example:**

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

Waits for a UserOperation to be included in a block.

```typescript
async function waitForUserOperation(
  smartAccountClient: SmartAccountClient,
  userOpHash: Hash
): Promise<Hash>
```

**Parameters:**

- `smartAccountClient`: Smart account client instance
- `userOpHash`: UserOperation hash from `sendUserOperation`

**Returns:** Transaction hash

**Example:**

```typescript
const txHash = await waitForUserOperation(smartAccount, userOpHash)
```

---

### Aave Integration (`src/lib/aave.ts`)

#### `createApproveCall`

Creates an ERC20 approve transaction call.

```typescript
function createApproveCall(
  tokenAddress: Address,
  spenderAddress: Address,
  amount: bigint
): { to: Address; data: `0x${string}`; value: bigint }
```

**Parameters:**

- `tokenAddress`: Token contract address
- `spenderAddress`: Address to approve
- `amount`: Amount to approve

**Returns:** Transaction call object

---

#### `createAaveDepositCall`

Creates an Aave V3 deposit (supply) transaction call.

```typescript
function createAaveDepositCall(
  tokenAddress: Address,
  amount: bigint,
  onBehalfOf: Address
): { to: Address; data: `0x${string}`; value: bigint }
```

**Parameters:**

- `tokenAddress`: Token to deposit
- `amount`: Amount to deposit
- `onBehalfOf`: Address receiving the aTokens

**Returns:** Transaction call object

---

#### `createAaveDepositSupertransaction`

Creates a batch transaction for approve + deposit.

```typescript
function createAaveDepositSupertransaction(
  tokenAddress: Address,
  amount: bigint,
  smartAccountAddress: Address
): Array<{ to: Address; data: `0x${string}`; value: bigint }>
```

**Parameters:**

- `tokenAddress`: Token to deposit
- `amount`: Amount to deposit
- `smartAccountAddress`: Smart account address

**Returns:** Array of transaction calls

**Example:**

```typescript
const calls = createAaveDepositSupertransaction(
  USDC_ADDRESS,
  parseUnits('10', 6),
  smartAccountAddress
)
```

---

## Utility Functions (`src/utils/helpers.ts`)

#### `formatAddress`

Shortens an address for display.

```typescript
function formatAddress(address: string, chars = 4): string
```

**Example:**

```typescript
formatAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb')
// Returns: "0x74...0bEb"
```

---

#### `formatAmount`

Formats a bigint amount with decimals.

```typescript
function formatAmount(amount: bigint, decimals: number): string
```

**Example:**

```typescript
formatAmount(1000000n, 6)
// Returns: "1.000000"
```

---

#### `parseAmount`

Parses a string amount to bigint.

```typescript
function parseAmount(amount: string, decimals: number): bigint
```

**Example:**

```typescript
parseAmount('10.5', 6)
// Returns: 10500000n
```

---

## React Hooks

### Wagmi Hooks

The app uses standard Wagmi hooks:

- `useAccount()` - Get connected account info
- `useConnect()` - Connect wallet
- `useDisconnect()` - Disconnect wallet
- `useBalance()` - Get account balance

See [Wagmi documentation](https://wagmi.sh/react/hooks/useAccount) for more details.

---

## Constants (`src/config/constants.ts`)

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

## Types (`src/types/index.ts`)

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

## Contract ABIs

### ERC20 (`src/contracts/abis.ts`)

- `approve(address spender, uint256 amount)`
- `balanceOf(address account)`
- `decimals()`
- `symbol()`

### Aave V3 Pool (`src/contracts/abis.ts`)

- `supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode)`
- `withdraw(address asset, uint256 amount, address to)`
- `getUserAccountData(address user)`

---

## Error Handling

All async functions may throw errors. Always wrap in try/catch:

```typescript
try {
  const result = await someAsyncFunction()
} catch (error: any) {
  console.error('Operation failed:', error)
  // Handle error
}
```

Common errors:

- `"Insufficient funds for gas"` - Smart account needs ETH
- `"User rejected the request"` - User declined in wallet
- `"Invalid signature"` - Signature validation failed
- `"Nonce too low"` - UserOp nonce issue
