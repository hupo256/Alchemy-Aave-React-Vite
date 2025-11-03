# 快速开始指南

5 分钟快速上手！

## 前置要求

- 已安装 Node.js 18+
- MetaMask 浏览器扩展
- 基本的 Web3 知识

## 步骤 1：安装依赖

```bash
npm install
```

## 步骤 2：获取 API 密钥

### Alchemy API 密钥

1. 访问 [https://dashboard.alchemy.com/](https://dashboard.alchemy.com/)
2. 注册或登录
3. 创建新应用
4. 选择 "Ethereum" 和 "Sepolia"
5. 复制你的 API 密钥

### Pimlico API 密钥

1. 访问 [https://dashboard.pimlico.io/](https://dashboard.pimlico.io/)
2. 注册或登录
3. 创建新项目
4. 复制你的 API 密钥

## 步骤 3：配置环境变量

```bash
# 复制示例文件
cp .env.example .env

# 编辑 .env 并添加你的密钥
VITE_ALCHEMY_API_KEY=your_alchemy_key_here
VITE_PIMLICO_API_KEY=your_pimlico_key_here
```

## 步骤 4：获取测试代币

### Sepolia ETH

1. 访问 [https://sepoliafaucet.com/](https://sepoliafaucet.com/)
2. 输入你的 MetaMask 地址
3. 获取 0.5 Sepolia ETH

### 测试 USDC

1. 访问 [https://staging.aave.com/faucet/](https://staging.aave.com/faucet/)
2. 连接你的钱包
3. 切换到 Sepolia 网络
4. 铸造测试 USDC

## 步骤 5：运行应用

```bash
npm run dev
```

打开 [http://localhost:5173](http://localhost:5173)

## 步骤 6：使用应用

### 连接钱包

1. 点击"连接钱包"
2. 选择 MetaMask
3. 批准连接
4. 如有提示，切换到 Sepolia

### 查看智能账户

你的 SimpleAccount 地址将自动显示。

### 为智能账户充值

**重要提示：** 向你的智能账户地址发送一些 Sepolia ETH 用于支付 gas 费用。

你可以复制智能账户地址，然后从 MetaMask 发送 ETH。

### 存款到 Aave

1. 确保你的智能账户有：
   - Sepolia ETH（用于 gas）
   - USDC 代币（用于存款）
2. 输入金额（例如，10 USDC）
3. 点击"存款到 Aave"
4. 等待确认
5. 在 Etherscan 上查看交易

## 故障排查

### "智能账户未初始化"

确保 `.env` 中正确设置了 API 密钥

### "Gas 费用不足"

向你的智能账户地址发送 Sepolia ETH

### "交易失败"

- 检查智能账户是否有 ETH 用于 gas
- 检查智能账户是否有 USDC 代币
- 尝试较小的金额

### MetaMask 无法连接

- 确保你在 Sepolia 网络上
- 刷新页面
- 清除浏览器缓存

## 下一步

- 阅读完整的 [README.md](../README.md)
- 查看 [AA 指南](./AA_GUIDE.md)
- 探索[开发指南](./DEVELOPMENT.md)

## 需要帮助？

- 在 GitHub 上开 issue
- 查看 README 中的故障排查部分
- 查阅 `docs/` 中的文档

---

**预计时间：** 5-10 分钟

**难度：** 适合初学者
