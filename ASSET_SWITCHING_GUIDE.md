# 资产切换指南 - 解决 Aave Supply Cap 问题

## 问题说明

当你遇到错误 "Aave 拒绝存款：该资产的 Supply Cap（供给上限）已满" 时，这意味着该资产在 Aave 测试网上已经达到了存款上限。

## 解决方案

### 方案 1：使用资产选择器（推荐）✅

项目已更新，现在可以在 UI 中直接切换不同的测试资产：

1. **USDC** - USD Coin（稳定币，6 位小数）

   - 地址: `0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8`

2. **DAI** - DAI Stablecoin（稳定币，18 位小数）

   - 地址: `0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357`

3. **LINK** - Chainlink Token（18 位小数）
   - 地址: `0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5`

### 如何切换资产

1. 在 Aave Deposit 组件中，你会看到一个 **"选择资产"** 下拉菜单
2. 如果 USDC Supply Cap 已满，选择 **DAI** 或 **LINK**
3. 输入存款金额（注意不同资产的小数位不同）
4. 点击 "Deposit to Aave" 按钮

### 获取测试代币

#### 方法 1：Aave Faucet（推荐）

访问 Aave 官方测试网 Faucet：

```url
https://staging.aave.com/faucet/
```

连接你的钱包，可以一键获取多种测试代币（USDC、DAI、LINK 等）

#### 方法 2：通过区块浏览器

在 Sepolia Etherscan 上找到代币合约，如果有 faucet 功能可以直接调用。

#### 方法 3：从其他水龙头获取

- DAI: 可以从 MakerDAO 测试网水龙头获取
- LINK: 可以从 Chainlink 测试网水龙头获取

### 方案 2：使用 WETH（备选）

如果你的 AA 账户有 ETH，可以使用 "使用 ETH → WETH 存款" 功能：

1. 输入要包裹的 ETH 数量
2. 点击按钮，系统会自动将 ETH 包裹成 WETH 并存入 Aave

## 技术细节

### 代码更改

1. **新增常量** (`src/config/constants.ts`):

   ```typescript
   export const DAI_ADDRESS = '0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357'
   export const LINK_ADDRESS = '0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5'
   ```

2. **资产定义** (`src/components/AaveDeposit.tsx`):

   ```typescript
   type TestAsset = {
     symbol: string
     address: string
     decimals: number
     description: string
   }
   ```

3. **增强的余额函数** (`src/lib/balance.ts`):
   - 现在支持查询任何 ERC20 代币余额
   - 自动处理原生 ETH 和 ERC20 代币

### 资产配置

所有测试资产都配置为使用 Aave V3 Sepolia 市场的真实合约地址。

## 常见问题

### Q: 为什么我的余额显示为 0？

A: 你需要先从测试网水龙头获取该资产的测试代币。

### Q: DAI 或 LINK 是否也可能达到 Supply Cap？

A: 可能，但测试网上这些资产的 Supply Cap 通常更高，不太容易达到上限。

### Q: 如何查看当前资产的 Supply Cap 状态？

A: 在页面下方的 "Aave 资产清单" 中可以查看每个资产的供应上限和当前供应量。

### Q: 切换资产后需要重新授权吗？

A: 是的，每个 ERC20 代币都需要单独授权给 Aave Pool 合约。

## 资源链接

- [Aave Sepolia Testnet Faucet](https://staging.aave.com/faucet/)
- [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [Aave V3 Sepolia Market](https://app.aave.com/?marketName=proto_sepolia_v3)

## 更新日志

- **2025-11-07**: 添加资产选择器功能，支持 USDC、DAI、LINK 三种测试资产
