# Aave AA DApp

一个基于 Account Abstraction (AA) 和 Aave V3 的去中心化应用，支持免 Gas 费的 DeFi 操作。
技术 stack: React, TypeScript, Vite, TailwindCSS, React Router, Wagmi, Biconomy, Viem, Aave V3, Sepolia Testnet.

## ✨ 功能特性

### 核心功能

- 🔐 **Account Abstraction (AA)** - 使用 Biconomy 智能账户
- ⛽ **Paymaster 赞助 Gas** - 用户无需持有 ETH 即可操作
- 💰 **Aave V3 集成** - 存款、借贷、还款、提现
- 🎨 **暗黑模式设计** - 统一的现代化 UI
- 📊 **实时数据** - 账户余额、健康因子、交易历史

### 页面功能

- **首页** - 功能导航和项目介绍
- **充值/借贷** - Aave 协议操作（存款、借贷、还款、提现）
- **资产** - 钱包余额和 Aave 头寸查看
- **历史** - 交易记录、事件日志与分页浏览
- **账户** - EOA/AA 地址管理和余额查看

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- pnpm >= 8

### 安装依赖

```bash
pnpm install
```

### 环境配置

创建 `.env` 文件并配置以下变量：

```env
# Alchemy API Key
VITE_ALCHEMY_API_KEY=your_alchemy_api_key

# Biconomy Paymaster API Key
VITE_PAYMASTER_API_KEY=your_biconomy_paymaster_key

# WalletConnect Project ID
VITE_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

详细配置说明见 [docs/ENV_VARS.md](docs/ENV_VARS.md)

### 启动开发服务器

```bash
pnpm dev
```

访问 <http://localhost:5173>

> 🔎 提示：`/history` 路由默认每页展示 10 条记录，可在 `src/pages/History.tsx` 中调整 `PAGE_SIZE`。

### 构建生产版本

```bash
pnpm build
pnpm preview
```

## 📁 项目结构

```text
src/
├── common/             # 通用配置和数据
│   ├── assetsMeta.ts   # 资产元数据
│   ├── assetConfigs.ts # 统一资产配置（余额网格、资产选择器等）
│   ├── balanceGridConfig.ts # 余额网格配置
│   ├── icons.tsx      # 图标组件
│   ├── uiText.ts       # UI 文本
│   └── urls.ts         # URL 工具
├── components/        # React 组件
│   ├── AaveDeposit.tsx # 存款组件
│   ├── AaveBorrow.tsx  # 借贷组件
│   ├── AaveRepay.tsx   # 还款组件
│   ├── AaveWithdraw.tsx # 提现组件
│   ├── BalanceCard.tsx # 余额卡片
│   ├── BalanceGridItem.tsx # 余额网格组件
│   ├── Layout.tsx      # 页面布局
│   ├── RefreshButton.tsx # 刷新按钮
│   ├── UsdcFaucet.tsx  # USDC 水龙头
│   └── WalletConnect.tsx # 钱包连接
├── pages/              # 页面组件
│   ├── Home.tsx        # 首页
│   ├── Account.tsx     # 账户页
│   ├── Assets.tsx      # 资产页
│   ├── History.tsx     # 历史页
│   └── Paymaster.tsx   # 充值/借贷页
├── config/             # 配置文件
│   ├── assets.ts       # 资产配置（地址、价格等）
│   ├── constants.ts    # 常量定义
│   ├── faucet.ts       # 水龙头配置
│   └── wagmi.ts        # Wagmi 配置
├── lib/                # 工具库
│   ├── aa.ts           # AA 账户逻辑
│   ├── aave.ts         # Aave 协议交互
│   ├── balance.ts      # 余额查询
│   ├── erc20.ts        # ERC20 操作
│   ├── history.ts      # 历史记录
│   ├── queries.ts      # React Query hooks
│   ├── usdc.ts         # USDC 相关
│   └── weth.ts         # WETH 转换
├── contracts/          # 合约 ABI
│   └── abis.ts
└── types/              # TypeScript 类型
    └── index.ts
```

## 🕒 历史记录与性能优化

- `src/lib/history.ts` 中的 `fetchAaveHistory` 会按区块段调用 `eth_getLogs`，单个请求最多扫描 `900` 个区块以规避 thirdweb RPC 的 “Log response size exceeded” 限制。
- 日志会在本地解码并按账户过滤，同一交易只解析一次；随后由 `hydrateTimestamps` 统一批量读取区块时间戳并写入缓存，避免频繁 `eth_getBlockByNumber`。
- `/history` 页面基于 `useAaveHistory` 和客户端分页（默认 10 条/页），筛选器与分页状态联动，刷新按钮会复用 React Query，减少无意义重复请求。
- 如需调整策略，可在 `HistoryPage` 中修改 `PAGE_SIZE`，或在 `history.ts` 中调整 `LOG_BLOCK_LIMIT`、`MAX_CHUNKS` 等常量。

## 🛠️ 技术栈

### 前端框架

- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **TailwindCSS** - 样式框架
- **React Router** - 路由管理

### Web3 工具

- **Viem** - 以太坊交互库
- **Wagmi** - React Hooks for Ethereum
- **Biconomy** - Account Abstraction SDK
- **WalletConnect** - 钱包连接协议

### DeFi 协议

- **Aave V3** - 借贷协议 (Sepolia Testnet)
- **Sepolia Testnet** - 测试网络

## 📚 详细文档

- [开发指南](docs/DEVELOPMENT_zh.md) - 开发流程和最佳实践
- [环境变量](docs/ENV_VARS.md) - 配置说明
- [AA 指南](docs/AA_GUIDE.md) - Account Abstraction 详解
- [更新日志](CHANGELOG.md) - 版本历史

## 🎨 设计系统

### 颜色方案

- 主背景：`#0f1419`
- 卡片背景：`#1a1f2e`
- 边框：`border-gray-800`
- 主文字：`text-gray-100`
- 次要文字：`text-gray-400`

### 组件规范

- 所有图标使用矢量 SVG
- 统一的卡片圆角和阴影
- 一致的 hover 和 active 状态
- 响应式设计支持

## 🔧 常用命令

```bash
# 开发
pnpm dev                # 启动开发服务器
pnpm build              # 构建生产版本
pnpm preview            # 预览生产构建

# 代码检查
pnpm lint               # ESLint 检查
pnpm type-check         # TypeScript 类型检查

```

## 🤝 贡献指南

欢迎贡献！请查看 [CONTRIBUTING.md](CONTRIBUTING.md)

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE)

## 🔗 相关链接

- [Aave V3 文档](https://docs.aave.com/developers/getting-started/readme)
- [Biconomy 文档](https://docs.biconomy.io/)
- [Viem 文档](https://viem.sh/)
- [Wagmi 文档](https://wagmi.sh/)

## ⚠️ 免责声明

本项目仅用于学习和测试目的。请勿在主网使用未经审计的代码。
