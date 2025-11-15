# 更新日志

## [2.0.0] - 2025-01-15

### 重大更新

- 🎨 全站统一暗黑模式设计
- 🔄 所有图标替换为矢量 SVG
- 📦 提取共享配置和组件
- 🧹 清理未使用的代码和文档

### 新增功能

- ✨ 添加资产配置模块 (`config/assets.ts`)
- ✨ 创建图标组件库 (`components/icons/`)
- ✨ 优化健康因子显示（矢量图标状态）
- ✨ 统一 EOA/AA 卡片布局

### 改进

- 💅 统一所有页面配色方案
- ♻️ 重构资产选择器组件
- 🔧 优化 React Query 缓存策略
- 📝 更新文档结构

### 删除

- 🗑️ 删除未使用组件：AaveReservesList, AccountInfo, AddTokenButton, StatusBar, UsdcAllowancePanel
- 🗑️ 删除冗余文档文件
- 🗑️ 删除示例代码 (example.ts)

### 修复

- 🐛 修复 Paymaster 429 错误
- 🐛 修复健康因子计算
- 🐛 修复 ETH/WETH 转换问题

## [1.0.0] - 2024-12-01

### 初始版本

- 🎉 Aave V3 集成（存款、借贷、还款、提现）
- 🔐 Account Abstraction (Biconomy)
- ⛽ Paymaster Gas 赞助
- 📊 交易历史查看
- 💼 账户管理
