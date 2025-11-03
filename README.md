# SimpleAccount + Aave V3 Supertransaction

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue)
![React](https://img.shields.io/badge/React-18.2-61dafb)
![Viem](https://img.shields.io/badge/Viem-2.7-yellow)
![Wagmi](https://img.shields.io/badge/Wagmi-2.5-purple)

A complete demo of **Account Abstraction (AA)** using **SimpleAccount** implementation with **Aave V3** deposit functionality bundled as a **Supertransaction** on **Sepolia testnet**.

## 🌟 Features

- ✅ **Account Abstraction (ERC-4337)** with SimpleAccount
- ✅ **Alchemy AA SDK** for smart account management
- ✅ **Pimlico** as Bundler & Paymaster
- ✅ **Aave V3** integration (deposit functionality)
- ✅ **Supertransaction**: Approve + Deposit in a single UserOperation
- ✅ **React + TypeScript** frontend
- ✅ **Wagmi + Viem** for blockchain interactions
- ✅ **Sepolia testnet** deployment

## 🏗️ Architecture

```
┌─────────────────┐
│   EOA Wallet    │ (MetaMask, etc.)
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ SimpleAccount   │ (Smart Contract Wallet)
│  (Counterfact)  │
└────────┬────────┘
         │
         ↓ (UserOperation)
┌─────────────────┐
│  Pimlico        │ (Bundler)
│  Bundler        │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  EntryPoint     │ (ERC-4337)
└────────┬────────┘
         │
         ↓ (Batch Calls)
┌─────────────────┬─────────────────┐
│   ERC20 Token   │   Aave V3 Pool  │
│   (approve)     │   (supply)      │
└─────────────────┴─────────────────┘
```

## 📋 Prerequisites

Before you begin, ensure you have:

1. **Node.js** (v18 or higher)
2. **npm** or **yarn** or **pnpm**
3. **MetaMask** or another Web3 wallet
4. **Sepolia ETH** for gas fees
5. **USDC on Sepolia** for testing deposits

### Getting Test Tokens

- **Sepolia ETH**: Get from [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)
- **USDC on Sepolia**: Use [Aave Faucet](https://staging.aave.com/faucet/)

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd aAccount
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Set Up Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:

```env
VITE_ALCHEMY_API_KEY=your_alchemy_api_key_here
VITE_PIMLICO_API_KEY=your_pimlico_api_key_here
```

#### Get Your API Keys

- **Alchemy**: [https://dashboard.alchemy.com/](https://dashboard.alchemy.com/)
- **Pimlico**: [https://dashboard.pimlico.io/](https://dashboard.pimlico.io/)

### 4. Run the Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📖 Usage

### Step 1: Connect Your Wallet

Click "Connect Your Wallet" and select your wallet (e.g., MetaMask).

### Step 2: View Your Smart Account

Once connected, your **SimpleAccount** address will be displayed. This is a counterfactual address that will be deployed on the first transaction.

**Important**: Make sure your smart account has enough ETH for gas fees, or configure a paymaster.

### Step 3: Deposit to Aave

1. Ensure your smart account has USDC tokens
2. Enter the amount you want to deposit
3. Click "Deposit to Aave (1 Transaction)"
4. Wait for the transaction to complete

The app will:

- Approve Aave Pool to spend your USDC
- Deposit USDC to Aave V3 Pool
- Both actions are bundled in a **single UserOperation**

## 🧪 Testing

### Manual Testing Checklist

- [ ] Connect wallet successfully
- [ ] Smart account address is displayed
- [ ] Smart account is funded with ETH and USDC
- [ ] Deposit transaction completes successfully
- [ ] Transaction appears on [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [ ] USDC balance increases in Aave V3

## 🔧 Configuration

### Smart Contract Addresses (Sepolia)

| Contract              | Address                                      |
| --------------------- | -------------------------------------------- |
| SimpleAccount Factory | `0x9406Cc6185a346906296840746125a0E44976454` |
| Aave V3 Pool          | `0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951` |
| USDC                  | `0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8` |
| EntryPoint v0.6       | `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789` |

### Customization

To modify contracts or networks, edit:

- `src/config/constants.ts` - Contract addresses and chain config
- `src/config/wagmi.ts` - Wagmi configuration

## 📁 Project Structure

```
aAccount/
├── src/
│   ├── components/           # React components
│   │   ├── WalletConnect.tsx # Wallet connection UI
│   │   ├── AccountInfo.tsx   # Smart account info
│   │   └── AaveDeposit.tsx   # Aave deposit form
│   ├── config/               # Configuration files
│   │   ├── constants.ts      # Contract addresses & constants
│   │   └── wagmi.ts          # Wagmi setup
│   ├── contracts/            # Contract ABIs
│   │   └── abis.ts          # ERC20 & Aave ABIs
│   ├── lib/                  # Core logic
│   │   ├── aa.ts            # Account Abstraction logic
│   │   └── aave.ts          # Aave transaction builders
│   ├── providers/            # React providers
│   │   └── WagmiProvider.tsx
│   ├── App.tsx              # Main app component
│   ├── main.tsx             # Entry point
│   └── index.css            # Styles
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Blockchain**:
  - Viem (Ethereum library)
  - Wagmi (React hooks)
  - Alchemy AA SDK (Account Abstraction)
  - Pimlico (Bundler & Paymaster)
- **Smart Contracts**:
  - ERC-4337 (Account Abstraction)
  - SimpleAccount implementation
  - Aave V3 Protocol

## 🔐 Security Notes

⚠️ **Important**:

- **Never commit your private keys** to version control
- The `.env` file is gitignored by default
- Use environment variables for all sensitive data
- This is a **demo project** - not production-ready
- Always audit smart contract interactions in production

## 🐛 Troubleshooting

### Common Issues

**Issue**: "Insufficient funds for gas"

- **Solution**: Fund your smart account with Sepolia ETH

**Issue**: "User rejected the request"

- **Solution**: Approve the transaction in your wallet

**Issue**: "Smart account not initialized"

- **Solution**: Make sure you have valid API keys in `.env`

**Issue**: Transaction fails

- **Solution**: Check that your smart account has both ETH (for gas) and USDC (for deposit)

## 📚 Learn More

- [ERC-4337 Specification](https://eips.ethereum.org/EIPS/eip-4337)
- [Alchemy AA SDK Docs](https://accountkit.alchemy.com/packages/aa-core/)
- [Pimlico Documentation](https://docs.pimlico.io/)
- [Aave V3 Documentation](https://docs.aave.com/developers/)
- [Wagmi Documentation](https://wagmi.sh/)
- [Viem Documentation](https://viem.sh/)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Alchemy for the AA SDK
- Pimlico for bundler infrastructure
- Aave for the lending protocol
- The ERC-4337 community

---

**Built with ❤️ using Account Abstraction**
