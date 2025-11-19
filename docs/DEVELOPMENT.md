# 开发指南

本文档提供项目的详细开发说明和最佳实践。

## 📋 目录

- [环境设置](#环境设置)
- [项目架构](#项目架构)
- [开发工作流](#开发工作流)
- [代码规范](#代码规范)
- [组件开发](#组件开发)
- [常见问题](#常见问题)

## 环境设置

### 必需工具

- Node.js >= 18
- pnpm >= 8
- Foundry (可选，用于合约测试)

### 安装

```bash
# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入必需的 API 密钥
```

详细配置说明见 [ENV_VARS.md](ENV_VARS.md)

## 项目架构

### 核心概念

**Account Abstraction (AA)**

- 使用 Biconomy 智能账户
- 支持 Paymaster 赞助 Gas
- 批量交易执行

**Aave V3 集成**

- 存款 (Supply)
- 借贷 (Borrow)
- 还款 (Repay)
- 提现 (Withdraw)

### 目录说明

```
src/
├── common/          # 通用配置和数据（重要）
│   ├── assetsMeta.ts        # 资产元数据（图标、描述等）
│   ├── assetConfigs.ts      # 统一资产配置（余额网格、资产选择器等）
│   ├── balanceGridConfig.ts # 余额网格配置（EOA/AA 余额显示）
│   ├── icons.tsx            # 图标组件
│   ├── uiText.ts            # UI 文本常量
│   └── urls.ts              # URL 工具函数
├── components/     # React 组件
│   ├── Aave*.tsx   # Aave 操作组件
│   ├── BalanceCard.tsx      # 余额卡片
│   └── BalanceGridItem.tsx  # 余额网格组件
├── pages/          # 路由页面
├── config/         # 配置文件
│   ├── assets.ts   # 资产配置（地址、价格等）
│   └── constants.ts # 合约地址
├── lib/            # 业务逻辑
│   ├── aa.ts       # AA 账户
│   ├── aave.ts     # Aave 交互
│   └── queries.ts  # React Query hooks
└── types/          # TypeScript 类型
```

## 开发工作流

### 1. 启动开发

```bash
pnpm dev  # http://localhost:5173
```

### 2. 代码检查

```bash
pnpm lint        # ESLint
pnpm type-check  # TypeScript
```

### 3. 构建

```bash
pnpm build    # 生产构建
pnpm preview  # 预览构建
```

## 代码规范

### 组件结构

```typescript
// ✅ 推荐：明确的类型定义
interface Props {
  amount: string
  onSuccess: () => void
}

export function Component({ amount, onSuccess }: Props) {
  // hooks
  const { data } = useQuery()

  // handlers
  const handleClick = () => {}

  // render
  return <div>...</div>
}
```

### 样式规范

统一使用暗黑模式配色：

- 主背景：`#0f1419`
- 卡片：`#1a1f2e`
- 边框：`border-gray-800`
- 文字：`text-gray-100` (主要)，`text-gray-400` (次要)

### 图标使用

所有图标必须使用矢量 SVG（`src/components/icons/`）：

```typescript
import { RefreshIcon, DollarIcon } from '@/components/icons'

<RefreshIcon className="h-4 w-4" />
<DollarIcon className="h-6 w-6 text-blue-400" />
```

## 组件开发

### 1. 使用资产配置

项目中的资产配置分为多个层次，统一管理：

**基础资产配置** (`config/assets.ts`)
```typescript
import { ASSET_CONFIG, getAssetConfig } from '@/config/assets'

// 获取基础配置（地址、价格、小数位等）
const usdc = getAssetConfig('USDC')
```

**统一资产配置** (`common/assetConfigs.ts`)
```typescript
import { 
  DEPOSIT_ASSETS, 
  BORROW_ASSETS,
  getDepositBalanceGridAssets,
  getAssetSelectorConfig 
} from '@/common/assetConfigs'

// 获取充值页面的余额网格配置
const balanceGridAssets = getDepositBalanceGridAssets({
  usdc: aaUsdc,
  dai: aaDai,
  link: aaLink,
  eth: aaEth,
})

// 获取资产选择器配置
const selectorAssets = getAssetSelectorConfig(BORROW_ASSETS, {
  usdc: aaUsdc,
  dai: aaDai,
  link: aaLink,
  weth: aaWeth,
})
```

**余额网格配置** (`common/balanceGridConfig.ts`)
```typescript
import { EOA_BALANCE_ASSETS, AA_BALANCE_ASSETS } from '@/common/balanceGridConfig'

// 用于 Account 页面的余额网格显示
const eoaAssets = EOA_BALANCE_ASSETS
const aaAssets = AA_BALANCE_ASSETS
```
console.log(usdc.decimals) // 6
console.log(usdc.address) // 0x...
```

### 2. React Query Hooks

```typescript
import { useAaAddress, useUsdcBalance } from '@/lib/queries'

const { data: aaAddress } = useAaAddress(eoaAddress)
const { data: balance, refetch } = useUsdcBalance(aaAddress)
```

### 3. AA 操作

```typescript
import { createAASmartAccount, sendUserOperation } from '@/lib/aa'

// 创建智能账户
const account = await createAASmartAccount(eoaAddress)

// 发送交易
const txHash = await sendUserOperation(account, [call])
```

### AA 发送与 Paymaster 回退（注意事项与调试）

项目中使用了统一的 `sendUserOperationWithFallback` 辅助函数来发送 UserOperation：

- 默认优先使用配置了 Alchemy Gas Manager（Paymaster）的 AA 客户端（赞助 Gas）。
- 当 Alchemy/Paymaster 返回配额或策略相关错误（例如配额用尽、策略限制、HTTP 429 等）时，函数会自动：
  1. 记录一次可读日志（时间戳 + 简要错误信息），
  2. 创建一个“无赞助”AA 客户端（用户自付 Gas），
  3. 使用无赞助客户端重试发送并等待上链结果。

关键点：

- 函数签名示例：

```ts
sendUserOperationWithFallback(eoaAddress, client, calls, (msg) => console.log(msg))
```

- `onLog` 参数会接收时间戳化的运行日志，便于 UI 层或调试工具显示回退流程（例如：检测到 paymaster 配额、已创建无赞助客户端、重试成功的 txHash 等）。
- 错误检测策略并非完全依赖字符串匹配：会检查 JSON-RPC `code`（例如 `-32602`）、HTTP 状态码（`429`）、以及 `response.data.error.message` / `cause` 等位置的关键字（如 `quota`、`Policy`、`rate limit`、`too many requests`）。

调试步骤：

1. 启动本地 dev：

```bash
pnpm install
pnpm dev
```

2. 在浏览器控制台或组件回调中观察 `onLog` 输出，典型日志：

```
2025-11-18T12:00:00.000Z - 正在通过 AA 客户端发送 UserOperation（尝试使用 sponsor）; calls=1
2025-11-18T12:00:01.000Z - sendUserOperation 出错: Policy's max count per spender exceeded
2025-11-18T12:00:01.200Z - ⚠️ 检测到 Paymaster 配额/策略错误，准备回退到无赞助客户端（用户自付 Gas）
2025-11-18T12:00:02.000Z - 已创建无赞助 AA 客户端，准备重试 sendUserOperation（用户付费）
2025-11-18T12:00:03.500Z - waitForUserOperation 返回 txHash=0x...（无赞助 / 用户自付）
```

3. 如果遇到未被捕获的 Paymaster 错误，请把完整的 error 对象粘贴到 Issue/日志中（包含 `response.status`、`response.data`、`cause` 字段），以便扩展检测规则。

4. 本地模拟 Paymaster 限流：可以在请求层或 Mock Provider 注入一个包含 `status: 429` 或 message 包含 `Policy` 的错误，验证回退逻辑是否触发。

添加代币或修改行为：

1. **添加基础资产配置** (`src/config/assets.ts`)
   - 添加代币地址、小数位、价格等信息

2. **更新统一资产配置** (`src/common/assetConfigs.ts`)
   - 更新相应的资产列表（如 `DEPOSIT_ASSETS`、`BORROW_ASSETS` 等）

3. **更新余额网格配置** (`src/common/balanceGridConfig.ts`)
   - 如需在 Account 页面显示，更新 `EOA_BALANCE_ASSETS` 或 `AA_BALANCE_ASSETS`

4. **更新资产元数据** (`src/common/assetsMeta.ts`)
   - 添加图标、描述等 UI 相关配置

参考现有实现：`src/config/assets.ts`、`src/common/assetConfigs.ts`、`src/lib/aa.ts`

## 常见问题

### Q: Paymaster 429 错误？

**A:** 请求频率限制。解决方案：

- 添加手动刷新按钮
- 减少自动刷新频率
- 实现请求节流

### Q: 如何添加新代币？

**A:**

1. 在 `config/constants.ts` 添加地址
2. 在 `config/assets.ts` 添加基础配置
3. 在 `common/assetConfigs.ts` 更新相应的资产列表
4. 如需在余额网格显示，更新 `common/balanceGridConfig.ts`

### Q: 健康因子显示错误？

**A:** 检查：

- Aave V3 Pool 地址正确
- 小数位处理（8 位）
- 价格数据准确性

## Git 提交规范

```bash
feat: 新功能
fix: Bug 修复
docs: 文档更新
style: 代码格式
refactor: 重构
perf: 性能优化
test: 测试
chore: 构建/工具

# 示例
feat(aave): 添加提现功能
fix(ui): 修复余额显示
docs: 更新开发指南
refactor: 统一资产配置管理，提取到 /common 目录
```

## 性能优化

### React Query 缓存

```typescript
useQuery({
  queryKey: ['balance', address],
  queryFn: () => getBalance(address),
  staleTime: 30000, // 30秒
  cacheTime: 300000, // 5分钟
})
```

### 避免重渲染

```typescript
import { memo, useMemo, useCallback } from 'react'

// 组件缓存
export const Card = memo(({ data }: Props) => <div>...</div>)

// 值缓存
const total = useMemo(() => calculate(data), [data])

// 函数缓存
const onClick = useCallback(() => handle(), [handle])
```

### 历史记录请求策略

- `src/lib/history.ts` 的 `fetchAaveHistory` 会以 `900` 个区块为一个 chunk（`LOG_BLOCK_LIMIT`），依次请求 `eth_getLogs`，并在同一 chunk 内只发起一次 RPC 调用，从而避免 thirdweb 返回 `-32005 Log response size exceeded`。
- `decodeAaveLogMeta` 负责在前端过滤出与当前账号相关的事件，再由 `hydrateTimestamps` 批量拉取缺失的区块时间戳并写入 `blockTimestampCache`，最大限度减少 `eth_getBlockByNumber` 次数。
- `/history` 路由采用 React Query + 客户端分页。可在 `src/pages/History.tsx` 修改 `PAGE_SIZE` 或 `LOG_BLOCK_LIMIT`/`MAX_CHUNKS` 常量以平衡“加载范围”与“请求数量”。
- 调试建议：在 Network 面板中观察 `history.ts:239` 触发的 `eth_getLogs` 请求，并确认单次响应不会超过 ~6KB；如出现 429，可暂时提高 `staleTime` 或减少 `TARGET_EVENT_COUNT`。

## 部署

### Vercel

1. 连接 GitHub 仓库
2. 配置环境变量
3. 自动部署

### 手动部署

```bash
pnpm build
# 部署 dist/ 目录
```

## 相关资源

- [Viem 文档](https://viem.sh/)
- [Wagmi 文档](https://wagmi.sh/)
- [Biconomy 文档](https://docs.biconomy.io/)
- [Aave V3 文档](https://docs.aave.com/)
- [TailwindCSS 文档](https://tailwindcss.com/)
