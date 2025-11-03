# Account Abstraction Guide

## What is Account Abstraction (AA)?

Account Abstraction (ERC-4337) allows users to use smart contract wallets instead of traditional Externally Owned Accounts (EOAs). This enables:

- **Gasless transactions** (with paymasters)
- **Batch transactions** (multiple operations in one)
- **Social recovery** (recover account without seed phrase)
- **Custom validation logic** (e.g., multi-sig, session keys)

## Architecture Overview

```
┌──────────────┐
│  EOA Owner   │ (Your MetaMask wallet)
└──────┬───────┘
       │ owns
       ↓
┌──────────────────┐
│ Smart Account    │ (SimpleAccount contract)
│ (Counterfactual) │ - Not deployed initially
└──────┬───────────┘ - Deployed on first transaction
       │
       ↓ signs UserOperation
┌──────────────────┐
│   Bundler        │ (Pimlico)
│                  │ - Batches UserOps
└──────┬───────────┘ - Sends to EntryPoint
       │
       ↓
┌──────────────────┐
│   EntryPoint     │ (ERC-4337 contract)
│   0x5FF1...2789  │ - Validates UserOp
└──────┬───────────┘ - Executes calls
       │
       ↓
┌──────────────────┐
│  Target Contract │ (Aave, Uniswap, etc.)
└──────────────────┘
```

## Key Concepts

### 1. Smart Account (SimpleAccount)

A smart contract wallet that:

- Is controlled by an EOA owner
- Can execute arbitrary transactions
- Uses counterfactual deployment (address known before deployment)
- Implements ERC-4337 interface

**In this project:**

```typescript
const smartAccount = await createAASmartAccount(eoaAddress)
const scaAddress = await smartAccount.getAddress()
```

### 2. UserOperation

Similar to a transaction, but for smart accounts:

```typescript
interface UserOperation {
  sender: Address // Smart account address
  nonce: bigint // Prevents replay attacks
  initCode: `0x${string}` // Code to deploy account (if needed)
  callData: `0x${string}` // Actual transaction data
  callGasLimit: bigint // Gas for execution
  verificationGasLimit: bigint
  preVerificationGas: bigint
  maxFeePerGas: bigint
  maxPriorityFeePerGas: bigint
  paymasterAndData: `0x${string}` // Paymaster info
  signature: `0x${string}` // Owner's signature
}
```

### 3. Bundler

A service that:

- Collects UserOperations from multiple users
- Bundles them into a single transaction
- Sends to EntryPoint contract

**In this project:** Pimlico bundler

### 4. EntryPoint

The main ERC-4337 contract that:

- Validates UserOperations
- Executes the calls
- Handles gas payments

**Address:** `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789`

## How It Works in This Project

### 1. Create Smart Account

```typescript
// src/lib/aa.ts
const account = await createLightAccount({
  transport: http(RPC_URL),
  chain: sepolia,
  signer: owner, // Your EOA
})
```

This creates a **LightAccount** (Alchemy's SimpleAccount implementation).

### 2. Build Transaction Calls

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

### 3. Send UserOperation

```typescript
// src/lib/aa.ts
const userOpHash = await smartAccountClient.sendUserOperation({
  uo: calls, // Batch of calls
})
```

This:

1. Creates a UserOperation with all calls
2. Signs with EOA
3. Sends to Pimlico bundler
4. Returns UserOperation hash

### 4. Wait for Transaction

```typescript
const txHash = await smartAccountClient.waitForUserOperationTransaction({
  hash: userOpHash,
})
```

This polls the bundler until the UserOp is included in a block.

## Supertransaction Flow

**Traditional flow (2 transactions):**

```
1. User approves USDC → Wait for confirmation
2. User deposits to Aave → Wait for confirmation
```

**AA flow (1 UserOperation):**

```
1. User signs one UserOperation with both calls
   ├─ Approve USDC
   └─ Deposit to Aave
   Both executed atomically!
```

## Benefits of This Approach

1. **Better UX**: One signature instead of two
2. **Atomic**: Either both succeed or both fail
3. **Gas efficient**: One UserOp overhead instead of two transactions
4. **Future-proof**: Can add paymaster for gasless transactions

## Code Flow

```
User clicks "Deposit"
        ↓
createAaveDepositSupertransaction()
├─ Creates approve call
└─ Creates deposit call
        ↓
sendUserOperation(smartAccount, calls)
├─ Builds UserOperation
├─ Signs with EOA
└─ Sends to Pimlico
        ↓
waitForUserOperation(smartAccount, userOpHash)
├─ Polls bundler
└─ Returns transaction hash
        ↓
Transaction confirmed!
```

## Gas & Fees

### Who Pays Gas?

In this project: **Smart account pays gas** (needs ETH)

Options:

1. **Self-funded**: Smart account has ETH
2. **Paymaster**: Third party pays gas (not implemented here)

### Gas Calculation

```typescript
totalGas = callGasLimit + verificationGasLimit + preVerificationGas
cost = totalGas * maxFeePerGas
```

## Counterfactual Deployment

Your smart account address is **deterministic**:

- Address is computed from: Factory + Owner + Salt
- Address exists before deployment
- Deployed automatically on first transaction

```typescript
// Address is known immediately
const address = await smartAccount.getAddress()

// But contract doesn't exist yet on-chain
// It will be deployed when you send first UserOp
```

## Security Considerations

1. **Owner Security**: EOA owner controls the smart account
2. **Signature Validation**: EntryPoint validates EOA signature
3. **Replay Protection**: Nonce prevents replay attacks
4. **Gas Limits**: Prevents DoS attacks

## Advanced Features (Not Implemented)

- **Paymaster**: Sponsor gas for users
- **Session Keys**: Temporary permissions
- **Multi-sig**: Multiple owners
- **Social Recovery**: Recover account via guardians
- **Spending Limits**: Restrict transaction amounts

## Debugging UserOperations

### Check UserOp Status

```typescript
// In browser console
const receipt = await publicClient.waitForTransactionReceipt({
  hash: userOpHash,
})
console.log(receipt)
```

### Common Issues

1. **Insufficient gas**: Fund smart account with ETH
2. **Invalid signature**: Check EOA is correct owner
3. **Nonce mismatch**: Wait for pending UserOps
4. **Call failed**: Check approve/deposit logic

## Resources

- [ERC-4337 Specification](https://eips.ethereum.org/EIPS/eip-4337)
- [Alchemy AA SDK](https://accountkit.alchemy.com/)
- [Pimlico Docs](https://docs.pimlico.io/)
- [SimpleAccount Source](https://github.com/eth-infinitism/account-abstraction/blob/develop/contracts/samples/SimpleAccount.sol)

## Next Steps

To extend this project:

1. **Add Paymaster**: Sponsor user gas fees
2. **Session Keys**: Allow temporary permissions
3. **Batch More**: Add swap, stake, etc.
4. **Social Recovery**: Implement guardian system
