# SimpleAccount + Aave V3 超级交易

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue)
![React](https://img.shields.io/badge/React-18.2-61dafb)
![Viem](https://img.shields.io/badge/Viem-2.7-yellow)
![Wagmi](https://img.shields.io/badge/Wagmi-2.5-purple)

一个完整的**账户抽象（AA）**演示项目，使用 **SimpleAccount** 实现，包含 **Aave V3** 存款功能，并通过**超级交易**在 **Sepolia 测试网**上打包执行。

## 🌟 特性

- ✅ **账户抽象（ERC-4337）**，基于 SimpleAccount
- ✅ **Alchemy AA SDK** 智能账户管理
- ✅ **Pimlico** 作为打包器和 Paymaster
- ✅ **Aave V3** 集成（存款功能）
- ✅ **超级交易**：在单个 UserOperation 中完成授权和存款
- ✅ **React + TypeScript** 前端
- ✅ **Wagmi + Viem** 区块链交互
- ✅ **Sepolia 测试网**部署

## 🏗️ 架构

```
┌─────────────────┐
│   EOA 钱包      │ (MetaMask 等)
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ SimpleAccount   │ (智能合约钱包)
│   (反事实)      │
└────────┬────────┘
         │
         ↓ (UserOperation)
┌─────────────────┐
│  Pimlico        │ (打包器)
│  Bundler        │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  EntryPoint     │ (ERC-4337)
└────────┬────────┘
         │
         ↓ (批量调用)
┌─────────────────┬─────────────────┐
│   ERC20 代币    │   Aave V3 资金池│
│   (approve)     │   (supply)      │
└─────────────────┴─────────────────┘
```

## 📋 前置要求

开始之前，请确保你已准备好：

1. **Node.js**（v18 或更高版本）
2. **npm** 或 **yarn** 或 **pnpm**
3. **MetaMask** 或其他 Web3 钱包
4. **Sepolia ETH** 用于支付 gas 费用
5. **Sepolia 上的 USDC** 用于测试存款

### 获取测试代币

- **Sepolia ETH**：从 [Alchemy Sepolia 水龙头](https://sepoliafaucet.com/) 获取
- **Sepolia 上的 USDC**：使用 [Aave 水龙头](https://staging.aave.com/faucet/)

## 🚀 快速开始

### 1. 克隆仓库

```bash
git clone <your-repo-url>
cd aAccount
```

### 2. 安装依赖

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. 配置环境变量

复制示例环境变量文件：

```bash
cp .env.example .env
```

编辑 `.env` 并添加你的 API 密钥：

```env
VITE_ALCHEMY_API_KEY=your_alchemy_api_key_here
VITE_PIMLICO_API_KEY=your_pimlico_api_key_here
```

#### 获取你的 API 密钥

- **Alchemy**：[https://dashboard.alchemy.com/](https://dashboard.alchemy.com/)
- **Pimlico**：[https://dashboard.pimlico.io/](https://dashboard.pimlico.io/)

### 4. 运行开发服务器

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

在浏览器中打开 [http://localhost:5173](http://localhost:5173)。

## 📖 使用说明

### 步骤 1：连接钱包

点击"连接钱包"并选择你的钱包（例如 MetaMask）。

### 步骤 2：查看智能账户

连接后，将显示你的 **SimpleAccount** 地址。这是一个反事实地址，将在第一笔交易时部署。

**重要提示**：确保你的智能账户有足够的 ETH 支付 gas 费用，或配置 paymaster。

### 步骤 3：存款到 Aave

1. 确保你的智能账户有 USDC 代币
2. 输入你想要存款的金额
3. 点击"存款到 Aave（1 笔交易）"
4. 等待交易完成

应用程序将：

- 授权 Aave 资金池使用你的 USDC
- 将 USDC 存入 Aave V3 资金池
- 两个操作打包在**单个 UserOperation** 中

## 🧪 测试

### 手动测试清单

- [ ] 成功连接钱包
- [ ] 显示智能账户地址
- [ ] 智能账户已充值 ETH 和 USDC
- [ ] 存款交易成功完成
- [ ] 交易显示在 [Sepolia Etherscan](https://sepolia.etherscan.io/) 上
- [ ] Aave V3 中的 USDC 余额增加

## 🔧 配置

### 智能合约地址（Sepolia）

| 合约                  | 地址                                         |
| --------------------- | -------------------------------------------- |
| SimpleAccount Factory | `0x9406Cc6185a346906296840746125a0E44976454` |
| Aave V3 Pool          | `0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951` |
| USDC                  | `0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8` |
| EntryPoint v0.6       | `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789` |

### 自定义配置

要修改合约或网络，请编辑：

- `src/config/constants.ts` - 合约地址和链配置
- `src/config/wagmi.ts` - Wagmi 配置

## 📁 项目结构

```
aAccount/
├── src/
│   ├── components/           # React 组件
│   │   ├── WalletConnect.tsx # 钱包连接 UI
│   │   ├── AccountInfo.tsx   # 智能账户信息
│   │   └── AaveDeposit.tsx   # Aave 存款表单
│   ├── config/               # 配置文件
│   │   ├── constants.ts      # 合约地址和常量
│   │   └── wagmi.ts          # Wagmi 配置
│   ├── contracts/            # 合约 ABI
│   │   └── abis.ts          # ERC20 和 Aave ABI
│   ├── lib/                  # 核心逻辑
│   │   ├── aa.ts            # 账户抽象逻辑
│   │   └── aave.ts          # Aave 交易构建器
│   ├── providers/            # React 提供者
│   │   └── WagmiProvider.tsx
│   ├── App.tsx              # 主应用组件
│   ├── main.tsx             # 入口文件
│   └── index.css            # 样式
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🛠️ 技术栈

- **前端**：React 18、TypeScript
- **构建工具**：Vite
- **样式**：Tailwind CSS
- **区块链**：
  - Viem（以太坊库）
  - Wagmi（React Hooks）
  - Alchemy AA SDK（账户抽象）
  - Pimlico（打包器和 Paymaster）
- **智能合约**：
  - ERC-4337（账户抽象）
  - SimpleAccount 实现
  - Aave V3 协议

## 🔐 安全注意事项

⚠️ **重要提示**：

- **切勿将私钥提交到版本控制系统**
- `.env` 文件默认已被 gitignore
- 所有敏感数据请使用环境变量
- 这是一个**演示项目** - 尚未达到生产环境标准
- 生产环境中务必审计智能合约交互

## 🐛 故障排查

### 常见问题

**问题**："Gas 费用不足"

- **解决方案**：为你的智能账户充值 Sepolia ETH

**问题**："用户拒绝请求"

- **解决方案**：在钱包中批准交易

**问题**："智能账户未初始化"

- **解决方案**：确保 `.env` 中有有效的 API 密钥

**问题**：交易失败

- **解决方案**：检查你的智能账户是否同时拥有 ETH（用于 gas）和 USDC（用于存款）

## 📚 了解更多

- [ERC-4337 规范](https://eips.ethereum.org/EIPS/eip-4337)
- [Alchemy AA SDK 文档](https://accountkit.alchemy.com/packages/aa-core/)
- [Pimlico 文档](https://docs.pimlico.io/)
- [Aave V3 文档](https://docs.aave.com/developers/)
- [Wagmi 文档](https://wagmi.sh/)
- [Viem 文档](https://viem.sh/)

## 🤝 贡献

欢迎贡献！请随时提交 Pull Request。

## 📄 许可证

本项目采用 MIT 许可证 - 详情请参见 LICENSE 文件。

## 🙏 致谢

- Alchemy 提供的 AA SDK
- Pimlico 提供的打包器基础设施
- Aave 提供的借贷协议
- ERC-4337 社区

---

**使用账户抽象技术构建 ❤️**
