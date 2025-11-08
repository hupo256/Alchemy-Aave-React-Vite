# 查询 aToken 地址

## 问题

aLINK 没有显示余额，但 aWETH 显示正常。

## 可能的原因

1. aLINK 地址不正确
2. 你充值的 LINK 实际上没有成功到账
3. 查询逻辑有问题

## 调试步骤

### 1. 检查浏览器控制台

刷新 `/assets` 页面，打开浏览器控制台（F12），查看：

```
[Assets] aToken 余额查询结果: {
  aLinkBalance: "...",
  aWethBalance: "36000000000000000",
  ...
}
```

### 2. 从 Aave UI 查询

访问 Aave Sepolia 测试网：https://app.aave.com/?marketName=proto_sepolia_v3

连接你的智能账户地址：`0x4f4D69bfBDA91C6DB5C16ef63cc2d319E09bc5b6`

查看：

- 是否显示 LINK 存款
- aLINK 代币地址是什么

### 3. 从 Etherscan 查询

访问你的交易记录：

- LINK 充值交易：`0x670faec77a751acb01d7bc1ba7b6da2fbb48fb9f43e428e8e108eb7ae1bb12b1`
- 查看交易详情中的 "Tokens Transferred"
- 找到 aLINK 代币的合约地址

### 4. 查询 Aave Protocol Data Provider

合约地址（如果已配置）：`AAVE_PROTOCOL_DATA_PROVIDER_ADDRESS`

调用方法：

```solidity
getReserveTokensAddresses(0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5)
// LINK 地址 -> 返回 [aToken, stableDebtToken, variableDebtToken]
```

## 当前配置的地址

```typescript
LINK_ADDRESS = '0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5'
AAVE_ALINK_ADDRESS = '0xc7B4c17861357B8ABB91F25581E7263E08DCB59c'
AAVE_AWETH_ADDRESS = '0x5b071b590a59395fE4025A0Ccc1FcC931AAc1830'
```

## 下一步

1. 检查控制台输出的 aLinkBalance 值
2. 如果为 "0" 或 undefined，需要验证 aLINK 地址
3. 如果 aLINK 地址错误，需要从 Etherscan 或 Aave UI 获取正确地址
