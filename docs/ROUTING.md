# 路由配置说明

## 概述

项目已使用 `react-router-dom` 配置了完整的路由系统，包含以下页面：

## 路由列表

| 路由       | 页面组件      | 说明                                    |
| ---------- | ------------- | --------------------------------------- |
| `/home`    | `Home.tsx`    | 首页 - 平台介绍和功能入口               |
| `/deposit` | `Deposit.tsx` | 充值页面 - 智能充值和传统充值           |
| `/account` | `Account.tsx` | 账户管理 - 查看钱包和智能账户信息       |
| `/details` | `Details.tsx` | 资产详情 - Aave 市场数据和 Gas 赞助状态 |
| `/`        | -             | 重定向到 `/home`                        |
| `*`        | -             | 404 重定向到 `/home`                    |

## 页面功能

### 🏠 首页 (`/home`)

**主要功能：**

- 平台介绍和欢迎信息
- 功能卡片导航（充值、账户、详情）
- 核心特性展示
- 使用统计数据

**特点：**

- 美观的卡片式布局
- 点击卡片快速导航到对应页面
- 展示平台关键指标

### 💰 充值页面 (`/deposit`)

**主要功能：**

- 智能充值模式：自动检测 Supply Cap，智能切换资产
- 传统充值模式：手动选择资产，灵活控制
- 模式切换按钮
- 两种模式的对比说明

**特点：**

- 集成 `SmartAaveDeposit` 组件
- 集成 `AaveDeposit` 组件
- 用户可以选择使用哪种充值方式

### 👤 账户页面 (`/account`)

**主要功能：**

- 显示 EOA 账户地址
- 显示 AA 智能账户地址
- 显示 USDC 和 ETH 余额
- 集成 `AccountInfo` 组件
- 操作按钮（查看历史、导出数据、设置）

**特点：**

- 需要连接钱包才能查看
- 美观的余额卡片展示
- 智能账户说明和提示

### 📊 详情页面 (`/details`)

**主要功能：**

- **Reserves 列表标签**：
  - 显示 Aave 所有资产
  - Supply Cap 状态
  - Total Supply 信息
  - 自动发现 Data Provider
- **Gas 赞助状态标签**：
  - Paymaster 健康检查
  - Gas Manager Policy 状态
  - 赞助功能测试

**特点：**

- 标签切换界面
- 实时数据展示
- 统计信息和外部链接

## 布局组件

### `Layout.tsx`

**功能：**

- 统一的页面布局
- 顶部导航栏（包含 Logo、导航链接、钱包连接）
- 响应式设计（桌面端和移动端）
- 页脚信息

**导航栏特点：**

- 高亮当前页面
- 桌面端横向导航
- 移动端可滚动导航
- 钱包连接按钮

## 技术实现

### 1. 路由配置

```tsx
// App.tsx
<BrowserRouter>
  <Layout>
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<Home />} />
      <Route path="/deposit" element={<Deposit />} />
      <Route path="/account" element={<Account />} />
      <Route path="/details" element={<Details />} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  </Layout>
</BrowserRouter>
```

### 2. 导航高亮

使用 `useLocation()` hook 检测当前路由：

```tsx
const location = useLocation()
const isActive = location.pathname === item.path
```

### 3. 页面导航

使用 `<Link>` 组件进行导航：

```tsx
import { Link } from 'react-router-dom'

;<Link to="/deposit">充值</Link>
```

## 文件结构

```
src/
├── App.tsx                    # 路由配置
├── pages/                     # 页面组件
│   ├── Home.tsx              # 首页
│   ├── Deposit.tsx           # 充值页面
│   ├── Account.tsx           # 账户页面
│   └── Details.tsx           # 详情页面
├── components/
│   ├── Layout.tsx            # 布局组件
│   ├── SmartAaveDeposit.tsx  # 智能充值组件
│   ├── AaveDeposit.tsx       # 传统充值组件
│   ├── AccountInfo.tsx       # 账户信息组件
│   ├── AaveReservesList.tsx  # Reserves 列表组件
│   └── SponsorHealthCheck.tsx # Gas 赞助检查组件
└── ...
```

## 使用方法

### 启动开发服务器

```bash
pnpm dev
```

### 访问页面

打开浏览器访问：

- 首页：http://localhost:5176/home
- 充值：http://localhost:5176/deposit
- 账户：http://localhost:5176/account
- 详情：http://localhost:5176/details

### 编程式导航

如果需要在代码中进行导航：

```tsx
import { useNavigate } from 'react-router-dom'

function MyComponent() {
  const navigate = useNavigate()

  const handleClick = () => {
    navigate('/deposit')
  }

  return <button onClick={handleClick}>去充值</button>
}
```

## 响应式设计

- **桌面端**：横向导航栏，所有链接一行显示
- **移动端**：可滚动的导航栏，适应小屏幕

## 未来扩展

可以考虑添加的功能：

1. 路由守卫（需要连接钱包才能访问某些页面）
2. 页面过渡动画
3. 面包屑导航
4. 侧边栏导航（针对更复杂的应用）
5. 二级路由（例如 `/account/transactions`）

## 相关依赖

```json
{
  "react-router-dom": "^7.9.5"
}
```

## 注意事项

1. **根路径重定向**：访问 `/` 会自动重定向到 `/home`
2. **404 处理**：访问不存在的路由会重定向到 `/home`
3. **状态保持**：在页面之间导航时，WagmiProvider 的状态会保持
4. **URL 更新**：导航时浏览器 URL 会相应更新，支持前进/后退按钮

## 测试

确保所有路由都能正常工作：

1. ✅ 首页加载
2. ✅ 页面之间的导航
3. ✅ 钱包连接状态在页面间保持
4. ✅ 浏览器前进/后退按钮
5. ✅ 直接访问 URL
6. ✅ 移动端响应式布局

路由配置完成！🎉
