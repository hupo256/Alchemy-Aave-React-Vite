# 如何创建新的 Paymaster 策略

## 🎯 快速步骤

### 1. 访问 Alchemy Dashboard

打开 [https://dashboard.alchemy.com/](https://dashboard.alchemy.com/) 并登录

### 2. 进入 Gas Manager

- 在左侧菜单找到 **"Gas Manager"** 或 **"Account Abstraction"**
- 点击进入

### 3. 创建新策略

点击 **"Create Policy"** 按钮

### 4. 填写策略信息

#### 基本信息

- **Policy Name**: `Aave DApp Sepolia` (任意名称)
- **Network**: `Sepolia Testnet`
- **Policy Type**: `Sponsored` (赞助模式)

#### Gas 预算（测试环境推荐）

- **Budget Type**: `Daily Budget` (每日预算)
- **Budget Amount**: `0.01 ETH` (或更多，根据需求)
- **Spend Limit**: `0.001 ETH` (单笔交易最大 Gas)

#### 可选限制

- **Max Transactions per User**: `100` (每个用户每天最多交易数)
- **Max Transactions per Day**: `1000` (策略每天总交易数)

### 5. 保存并复制 Policy ID

- 点击 **"Create Policy"** 保存
- 复制生成的 **Policy ID**（格式：`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`）

**⚠️ 重要提示：**

- 确保 Policy 是在**当前 API Key 所属的 App** 下创建的
- 如果 Policy 是在其他 App 下创建的，需要使用该 App 的 API Key

### 6. 更新 `.env` 文件

在项目根目录的 `.env` 文件中添加或更新：

```env
VITE_ALCHEMY_GAS_MANAGER_POLICY_ID=你的新策略ID
```

### 7. 重启开发服务器

```bash
# 停止当前服务器 (Ctrl+C)
pnpm dev
```

## ✅ 验证配置

1. 打开应用，尝试进行一次充值操作
2. 检查浏览器控制台，应该不再出现 "policy has ended" 错误
3. 如果交易成功执行，说明配置正确！

## 🔍 检查策略状态

访问策略详情页面：

```text
https://dashboard.alchemy.com/gas-manager/policy/{你的PolicyID}
```

检查：

- ✅ Status: **Active** (活跃)
- ✅ Budget Remaining: 有剩余预算
- ✅ 如果显示 "Ended" 或 "Inactive"，需要创建新策略

## ⚠️ 重要：Policy ID 必须与 API Key 匹配

### 常见错误："Policy ID(s) not found"

如果遇到以下错误：

```text
Policy ID(s) not found. Please ensure you're sending requests with the API key
associated with the policies' app, that the policies are active, and the network is allowed.
```

**原因：**
Policy ID 必须与 `.env` 文件中的 `VITE_ALCHEMY_API_KEY` 属于**同一个 Alchemy App**！

**解决方案：**

#### 方法 1: 在同一个 App 下创建 Policy（推荐）

1. 确认您当前使用的 API Key：

   - 查看 `.env` 文件中的 `VITE_ALCHEMY_API_KEY`

2. 在 Alchemy Dashboard 中找到这个 API Key 所属的 App：

   - 进入 [Apps 页面](https://dashboard.alchemy.com/apps)
   - 找到对应 API Key 的 App

3. **在该 App 下创建 Policy**：
   - 点击该 App
   - 进入 "Gas Manager" 或 "Account Abstraction" 标签
   - 在该 App 下创建新 Policy
   - 这样 Policy 和 API Key 就关联在一起了

#### 方法 2: 使用 Policy 所属 App 的 API Key

1. 找到 Policy 所属的 App：

   - 访问 Policy 详情页面
   - 查看 Policy 属于哪个 App

2. 使用该 App 的 API Key：
   - 进入该 App 的详情页
   - 复制该 App 的 API Key
   - 更新 `.env` 文件中的 `VITE_ALCHEMY_API_KEY`

### 如何确认 Policy 和 API Key 匹配？

1. **检查 App 关联**：

   ```text
   在 Alchemy Dashboard 中：
   - Apps → 选择您的 App → Gas Manager 标签
   - 查看该 App 下的所有 Policies
   - 确认您的 Policy ID 在这个列表中
   ```

2. **测试连接**：
   - 使用相同的 API Key 和 Policy ID
   - 如果错误消失，说明匹配成功

## 💡 常见问题

### Q: 策略创建后立即显示 "Ended"？

**A:** 检查：

- 预算是否设置为 0
- 是否选择了正确的网络（Sepolia Testnet）
- 策略类型是否选择了 "Sponsored"

### Q: 如何增加预算？

**A:** 在策略详情页面点击 "Edit"，修改 Budget Amount

### Q: 策略可以删除吗？

**A:** 可以，但不影响已提交的交易。建议创建新策略后再删除旧的

### Q: 主网和测试网策略可以共用吗？

**A:** 不可以，需要分别为每个网络创建策略

### Q: 为什么提示 "Policy ID not found"？

**A:** 最常见的原因是：

- Policy 和 API Key 不属于同一个 App
- 解决方法：确保在创建 Policy 的同一个 App 下使用该 App 的 API Key

### Q: 可以跨 App 使用 Policy 吗？

**A:** **不可以！** Policy 只能在创建它的 App 下使用，必须使用该 App 的 API Key

## 📚 更多信息

详细说明请参考：

- [Paymaster 工作原理](PAYMASTER_EXPLAINED.md)
- [环境变量配置](ENV_VARS.md)
