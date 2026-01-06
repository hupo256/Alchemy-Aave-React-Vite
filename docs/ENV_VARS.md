# Environment Variables Guide

This guide explains all environment variables used in the project.

## Required Variables

### `VITE_ALCHEMY_API_KEY`

**Description:** API key for Alchemy RPC provider

**Where to get it:**

1. Go to [https://dashboard.alchemy.com/](https://dashboard.alchemy.com/)
2. Sign up or log in
3. Click "Create App"
4. Fill in details:
   - Name: Your app name
   - Chain: Ethereum
   - Network: Sepolia
5. Click "Create App"
6. View your app and copy the API key

**Example:**

```env
VITE_ALCHEMY_API_KEY=your_32_character_key_here
```

**Used for:**

- RPC calls to Sepolia
- Reading blockchain data
- Sending transactions

---

### `VITE_PIMLICO_API_KEY`

**Description:** API key for Pimlico bundler service

**Where to get it:**

1. Go to [https://dashboard.pimlico.io/](https://dashboard.pimlico.io/)
2. Sign up or log in
3. Create a new project
4. Copy your API key

**Example:**

```env
VITE_PIMLICO_API_KEY=your_pimlico_key_here
```

**Used for:**

- Submitting UserOperations
- Bundler service
- Gas estimation for UserOps

---

### `VITE_ALCHEMY_GAS_MANAGER_POLICY_ID`

**Description:** Alchemy Gas Manager Policy ID for sponsoring user gas fees

**Where to get it:**

1. Go to [https://dashboard.alchemy.com/](https://dashboard.alchemy.com/)
2. Sign up or log in
3. Navigate to **"Gas Manager"** or **"Account Abstraction"** section
4. Click **"Create Policy"** or **"New Policy"**
5. Configure your policy:
   - **Network**: Select Sepolia Testnet (or your target network)
   - **Policy Type**: Sponsored
   - **Budget**: Set daily or total budget (e.g., 0.1 ETH)
   - **Spend Limit**: Max gas per transaction
6. Click **"Create Policy"**
7. Copy the **Policy ID** (format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

**Example:**

```env
VITE_ALCHEMY_GAS_MANAGER_POLICY_ID=12345678-abcd-1234-5678-123456789abc
```

**Used for:**

- Sponsoring gas fees for user transactions
- Enabling gasless transactions
- Paymaster functionality

**⚠️ Important:**

- If you see "policy has ended" error, create a new policy
- Test policies may have expiration dates
- Check policy status in Alchemy Dashboard regularly
- See [docs/PAYMASTER_EXPLAINED.md](docs/PAYMASTER_EXPLAINED.md) for detailed setup guide

---

## Optional Variables

### `VITE_OWNER_PRIVATE_KEY`

**Description:** Private key for testing (DO NOT USE IN PRODUCTION)

**⚠️ WARNING:**

- Only use for testing on testnets
- Never commit this to git
- Never use with real funds
- Never share this key

**Format:**

```env
VITE_OWNER_PRIVATE_KEY=0x1234567890abcdef...
```

**Used for:**

- Automated testing scripts
- Development/debugging
- Example script execution

**When to use:**

- Running the example script
- Automated testing
- CI/CD pipelines (with secrets)

**When NOT to use:**

- Production environments
- Public repositories
- Shared development

---

## Environment File Setup

### Development

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and add your keys:

```env
# Required
VITE_ALCHEMY_API_KEY=abc123...
VITE_PIMLICO_API_KEY=xyz789...

# Optional
# VITE_ALCHEMY_GAS_MANAGER_POLICY_ID=12345678-abcd-1234-5678-123456789abc
# VITE_OWNER_PRIVATE_KEY=0x...
```

### Production

For production deployment:

1. **Never include `.env` in git**
2. **Use platform-specific secret management:**

   - Vercel: Environment Variables in dashboard
   - Netlify: Site settings > Build & deploy > Environment
   - AWS: Secrets Manager
   - Docker: Docker secrets

3. **Set variables in hosting platform:**
   ```
   VITE_ALCHEMY_API_KEY=<production-key>
   VITE_PIMLICO_API_KEY=<production-key>
   ```

---

## Security Best Practices

### ✅ DO

- Keep `.env` in `.gitignore`
- Use different keys for dev/prod
- Rotate keys regularly
- Use environment-specific keys
- Store production keys securely

### ❌ DON'T

- Commit `.env` to git
- Share keys publicly
- Use production keys in development
- Hard-code keys in source
- Store keys in plain text

---

## Accessing Environment Variables

In the app code:

```typescript
// Vite exposes env vars with VITE_ prefix
const alchemyKey = import.meta.env.VITE_ALCHEMY_API_KEY
const pimlicoKey = import.meta.env.VITE_PIMLICO_API_KEY
```

**Note:** Only variables prefixed with `VITE_` are exposed to the client.

---

## Validation

The app validates required environment variables:

```typescript
// src/config/constants.ts
export const ALCHEMY_API_KEY = import.meta.env.VITE_ALCHEMY_API_KEY || ''
export const PIMLICO_API_KEY = import.meta.env.VITE_PIMLICO_API_KEY || ''

if (!ALCHEMY_API_KEY || !PIMLICO_API_KEY) {
  console.error('Missing required API keys')
}
```

---

## Troubleshooting

### "API key not found"

**Solution:**

1. Check `.env` file exists
2. Check variable names match exactly
3. Restart dev server after changing `.env`
4. Check for typos in variable names

### "Invalid API key"

**Solution:**

1. Verify key is correct
2. Check key hasn't expired
3. Verify key has correct permissions
4. Try generating a new key

### Changes not reflecting

**Solution:**

1. Restart Vite dev server
2. Clear browser cache
3. Check `.env` file location (must be in root)

---

## Example .env File

```env
# ============================================
# Required API Keys
# ============================================

# Alchemy RPC Provider
# Get from: https://dashboard.alchemy.com/
VITE_ALCHEMY_API_KEY=your_alchemy_key_here

# Pimlico Bundler
# Get from: https://dashboard.pimlico.io/
VITE_PIMLICO_API_KEY=your_pimlico_key_here

# ============================================
# Optional: For Testing Only
# ============================================

# Private key for automated testing
# WARNING: Never use with real funds!
# VITE_OWNER_PRIVATE_KEY=0x...

# ============================================
# Notes
# ============================================
# - Never commit this file to git
# - Use different keys for dev/prod
# - Rotate keys regularly
# - Keep keys secure
```

---

## Environment-Specific Configuration

### Development

```env
VITE_ALCHEMY_API_KEY=dev_key_here
VITE_PIMLICO_API_KEY=dev_key_here
```

### Staging

```env
VITE_ALCHEMY_API_KEY=staging_key_here
VITE_PIMLICO_API_KEY=staging_key_here
```

### Production

```env
VITE_ALCHEMY_API_KEY=prod_key_here
VITE_PIMLICO_API_KEY=prod_key_here
```

---

## Rate Limits

Be aware of API rate limits:

**Alchemy Free Tier:**

- 300M compute units/month
- ~100 requests/second

**Pimlico:**

- Check your plan limits
- Monitor usage in dashboard

**Tip:** Use different keys for development and production to avoid hitting limits.

---

## Support

If you have issues with API keys:

- **Alchemy:** [support@alchemy.com](mailto:support@alchemy.com)
- **Pimlico:** [Discord](https://discord.gg/pimlico) or docs

---

## Quick Reference

| Variable                          | Required | Purpose           | Get From                                                |
| --------------------------------- | -------- | ----------------- | ------------------------------------------------------- |
| `VITE_ALCHEMY_API_KEY`            | ✅ Yes   | RPC Provider      | [dashboard.alchemy.com](https://dashboard.alchemy.com/) |
| `VITE_PIMLICO_API_KEY`            | ✅ Yes   | Bundler           | [dashboard.pimlico.io](https://dashboard.pimlico.io/)   |
| `VITE_ALCHEMY_GAS_MANAGER_POLICY_ID` | ❌ No  | Paymaster (Gasless) | [dashboard.alchemy.com](https://dashboard.alchemy.com/) → Gas Manager |
| `VITE_OWNER_PRIVATE_KEY`          | ❌ No    | Testing only      | Your test wallet                                        |
