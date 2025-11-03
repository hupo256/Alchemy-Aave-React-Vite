# 开发指南

## 设置开发环境

### 前置要求

1. **Node.js**（v18 或更高版本）
2. **npm/yarn/pnpm** 包管理器
3. **Git** 用于版本控制
4. **MetaMask** 或其他 Web3 钱包

### 初始设置

```bash
# 克隆仓库
git clone <your-repo-url>
cd aAccount

# 安装依赖
npm install

# 复制环境变量
cp .env.example .env

# 用你的 API 密钥编辑 .env
# VITE_ALCHEMY_API_KEY=...
# VITE_PIMLICO_API_KEY=...
```

## 开发工作流

### 运行开发服务器

```bash
npm run dev
```

这将在 `http://localhost:5173` 启动 Vite 开发服务器

### 构建生产版本

```bash
npm run build
```

输出将在 `dist/` 目录中。

### 预览生产构建

```bash
npm run preview
```

### 代码检查

```bash
npm run lint
```

## 代码风格

### TypeScript

- 使用严格的 TypeScript 类型
- 尽可能避免 `any` 类型
- 使用接口定义对象形状
- 使用类型别名表示联合类型

### React

- 使用函数组件
- 使用 hooks 进行状态管理
- 保持组件小而专注
- 将可复用逻辑提取到自定义 hooks

### 命名约定

- **组件**：PascalCase（例如 `WalletConnect.tsx`）
- **文件**：工具使用 camelCase，组件使用 PascalCase
- **变量**：camelCase（例如 `smartAccount`）
- **常量**：UPPER_SNAKE_CASE（例如 `USDC_ADDRESS`）
- **类型/接口**：PascalCase（例如 `TransactionCall`）

## 项目架构

### 组件结构

```tsx
import { useState } from 'react'
import type { FC } from 'react'

interface MyComponentProps {
  // Props 定义
}

export const MyComponent: FC<MyComponentProps> = ({ prop1, prop2 }) => {
  // Hooks
  const [state, setState] = useState()

  // 处理函数
  const handleClick = () => {
    // 逻辑
  }

  // 渲染
  return (
    <div>
      {/* JSX */}
    </div>
  )
}
```

## 测试

### 手动测试清单

在提交代码前：

- [ ] 连接钱包成功
- [ ] 显示智能账户地址
- [ ] 存款交易完成
- [ ] 无控制台错误
- [ ] UI 响应正常

## 故障排查

### 常见开发问题

**HMR 不工作**
- 重启开发服务器
- 清除浏览器缓存

**TypeScript 错误**
- 运行 `npm run typecheck`
- 检查 tsconfig.json

**构建失败**
- 删除 `node_modules` 和 `dist`
- 重新安装：`npm install`
- 重新构建：`npm run build`

