# 快速解决 USDC Supply Cap 满额问题

## 🚀 快速开始

当你遇到 "Aave 拒绝存款：该资产的 Supply Cap（供给上限）已满" 错误时：

1. **在存款界面选择其他资产**

   - 点击 "选择资产" 下拉菜单
   - 选择 **DAI** 或 **LINK** 代替 USDC

2. **获取测试代币**

   - 访问 [Aave Faucet](https://staging.aave.com/faucet/)
   - 连接钱包并领取 DAI 或 LINK 测试代币

3. **正常存款**
   - 输入金额并点击 "Deposit to Aave"

## 📋 可用测试资产

| 资产 | 描述            | 小数位 | 合约地址                                     |
| ---- | --------------- | ------ | -------------------------------------------- |
| USDC | USD Coin        | 6      | `0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8` |
| DAI  | DAI Stablecoin  | 18     | `0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357` |
| LINK | Chainlink Token | 18     | `0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5` |

## 💡 提示

- DAI 和 LINK 的 Supply Cap 通常比 USDC 更高
- 每个资产需要单独授权给 Aave Pool
- 切换资产后，所有存款逻辑自动适配

详细说明请查看 [ASSET_SWITCHING_GUIDE.md](./ASSET_SWITCHING_GUIDE.md)
