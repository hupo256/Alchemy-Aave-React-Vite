# Development Guide

## Setting Up Development Environment

### Prerequisites

1. **Node.js** (v18 or higher)
2. **npm/yarn/pnpm** package manager
3. **Git** for version control
4. **MetaMask** or another Web3 wallet

### Initial Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd aAccount

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your API keys
# VITE_ALCHEMY_API_KEY=...
# VITE_PIMLICO_API_KEY=...
```

## Development Workflow

### Running the Development Server

```bash
npm run dev
```

This starts Vite dev server at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Linting

```bash
npm run lint
```

## Code Style

### TypeScript

- Use strict TypeScript types
- Avoid `any` types when possible
- Use interfaces for object shapes
- Use type aliases for unions

### React

- Use functional components
- Use hooks for state management
- Keep components small and focused
- Extract reusable logic into custom hooks

### Naming Conventions

- **Components**: PascalCase (e.g., `WalletConnect.tsx`)
- **Files**: camelCase for utils, PascalCase for components
- **Variables**: camelCase (e.g., `smartAccount`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `USDC_ADDRESS`)
- **Types/Interfaces**: PascalCase (e.g., `TransactionCall`)

## Project Architecture

### Component Structure

```tsx
import { useState } from 'react'
import type { FC } from 'react'

interface MyComponentProps {
  // Props definition
}

export const MyComponent: FC<MyComponentProps> = ({ prop1, prop2 }) => {
  // Hooks
  const [state, setState] = useState()

  // Handlers
  const handleClick = () => {
    // Logic
  }

  // Render
  return <div>{/* JSX */}</div>
}
```

### State Management

- Use React hooks for local state
- Use Wagmi hooks for blockchain state
- Keep state close to where it's used

### Error Handling

```tsx
try {
  // Operation
} catch (err: any) {
  console.error('Operation failed:', err)
  setError(err.message || 'Unknown error')
}
```

## Testing Locally

### Testing on Sepolia

1. Get Sepolia ETH from faucet
2. Get test USDC from Aave faucet
3. Connect wallet in the app
4. Fund your smart account
5. Test deposit functionality

### Debugging

- Use browser DevTools console
- Check network tab for failed requests
- Verify transactions on Sepolia Etherscan
- Check Alchemy/Pimlico dashboard for UserOps

## Common Development Tasks

### Adding a New Contract

1. Add address to `src/config/constants.ts`
2. Add ABI to `src/contracts/abis.ts`
3. Create helper functions in `src/lib/`
4. Create UI component if needed

### Adding a New Feature

1. Plan the feature
2. Create types if needed
3. Implement core logic in `src/lib/`
4. Create UI components
5. Test thoroughly
6. Update documentation

### Updating Dependencies

```bash
# Check for updates
npm outdated

# Update a specific package
npm update package-name

# Update all packages
npm update
```

## Environment Variables

Required variables in `.env`:

```env
VITE_ALCHEMY_API_KEY=<your-key>
VITE_PIMLICO_API_KEY=<your-key>
```

Optional:

```env
VITE_OWNER_PRIVATE_KEY=<for-testing-only>
```

## Git Workflow

### Branch Naming

- `feature/feature-name` - New features
- `fix/bug-name` - Bug fixes
- `docs/update-name` - Documentation updates
- `refactor/component-name` - Code refactoring

### Commit Messages

```
feat: Add new feature
fix: Fix bug in component
docs: Update README
refactor: Refactor AA logic
style: Format code
test: Add tests
chore: Update dependencies
```

## Troubleshooting

### TypeScript Errors

```bash
# Clear TypeScript cache
rm -rf node_modules/.cache

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Vite Build Issues

```bash
# Clear Vite cache
rm -rf node_modules/.vite

# Rebuild
npm run build
```

### Wallet Connection Issues

- Make sure MetaMask is on Sepolia network
- Clear browser cache
- Try disconnecting and reconnecting
- Check console for errors

## Best Practices

1. **Always test on testnet first**
2. **Never commit private keys**
3. **Use TypeScript types strictly**
4. **Keep components small and reusable**
5. **Handle errors gracefully**
6. **Add comments for complex logic**
7. **Update documentation with changes**
8. **Test before committing**

## Resources

- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Wagmi Documentation](https://wagmi.sh/)
- [Viem Documentation](https://viem.sh/)
