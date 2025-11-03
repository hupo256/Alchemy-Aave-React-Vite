# Quick Start Guide

Get up and running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- MetaMask browser extension
- Basic understanding of Web3

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Get API Keys

### Alchemy API Key

1. Go to [https://dashboard.alchemy.com/](https://dashboard.alchemy.com/)
2. Sign up or log in
3. Create a new app
4. Select "Ethereum" and "Sepolia"
5. Copy your API key

### Pimlico API Key

1. Go to [https://dashboard.pimlico.io/](https://dashboard.pimlico.io/)
2. Sign up or log in
3. Create a new project
4. Copy your API key

## Step 3: Configure Environment

```bash
# Copy the example file
cp .env.example .env

# Edit .env and add your keys
VITE_ALCHEMY_API_KEY=your_alchemy_key_here
VITE_PIMLICO_API_KEY=your_pimlico_key_here
```

## Step 4: Get Test Tokens

### Sepolia ETH

1. Go to [https://sepoliafaucet.com/](https://sepoliafaucet.com/)
2. Enter your MetaMask address
3. Get 0.5 Sepolia ETH

### Test USDC

1. Go to [https://staging.aave.com/faucet/](https://staging.aave.com/faucet/)
2. Connect your wallet
3. Switch to Sepolia network
4. Mint test USDC

## Step 5: Run the App

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Step 6: Use the App

### Connect Wallet

1. Click "Connect Your Wallet"
2. Select MetaMask
3. Approve the connection
4. Switch to Sepolia if prompted

### View Smart Account

Your SimpleAccount address will be displayed automatically.

### Fund Smart Account

**Important:** Send some Sepolia ETH to your smart account address for gas fees.

You can copy the smart account address and send ETH from MetaMask.

### Deposit to Aave

1. Make sure your smart account has:
   - Sepolia ETH (for gas)
   - USDC tokens (to deposit)
2. Enter amount (e.g., 10 USDC)
3. Click "Deposit to Aave"
4. Wait for confirmation
5. Check transaction on Etherscan

## Troubleshooting

### "Smart account not initialized"

Make sure your API keys are correctly set in `.env`

### "Insufficient funds for gas"

Send Sepolia ETH to your smart account address

### "Transaction failed"

- Check that smart account has ETH for gas
- Check that smart account has USDC tokens
- Try with a smaller amount

### MetaMask not connecting

- Make sure you're on Sepolia network
- Refresh the page
- Clear browser cache

## Next Steps

- Read the full [README.md](../README.md)
- Check out the [AA Guide](./AA_GUIDE.md)
- Explore the [Development Guide](./DEVELOPMENT.md)

## Need Help?

- Open an issue on GitHub
- Check the troubleshooting section in README
- Review the documentation in `docs/`

---

**Estimated time:** 5-10 minutes

**Difficulty:** Beginner-friendly
