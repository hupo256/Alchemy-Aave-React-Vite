# Project Structure

```
aAccount/
├── .github/                      # GitHub specific files
│   ├── workflows/
│   │   └── ci.yml               # CI/CD workflow
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md        # Bug report template
│   │   └── feature_request.md   # Feature request template
│   ├── pull_request_template.md # PR template
│   └── README.md                # GitHub README
│
├── .vscode/                      # VS Code settings
│   ├── extensions.json          # Recommended extensions
│   └── settings.json            # Workspace settings
│
├── src/                          # Source code
│   ├── components/              # React components
│   │   ├── WalletConnect.tsx    # Wallet connection UI
│   │   ├── AccountInfo.tsx      # Smart account display
│   │   └── AaveDeposit.tsx      # Aave deposit form
│   │
│   ├── config/                  # Configuration
│   │   ├── constants.ts         # Contract addresses & constants
│   │   └── wagmi.ts             # Wagmi configuration
│   │
│   ├── contracts/               # Contract ABIs
│   │   └── abis.ts              # ERC20 & Aave V3 ABIs
│   │
│   ├── lib/                     # Core logic
│   │   ├── aa.ts                # Account Abstraction logic
│   │   └── aave.ts              # Aave transaction builders
│   │
│   ├── providers/               # React providers
│   │   └── WagmiProvider.tsx    # Wagmi + React Query provider
│   │
│   ├── types/                   # TypeScript types
│   │   └── index.ts             # Common type definitions
│   │
│   ├── utils/                   # Utility functions
│   │   └── helpers.ts           # Helper functions
│   │
│   ├── App.tsx                  # Main app component
│   ├── main.tsx                 # Entry point
│   ├── index.css                # Global styles
│   ├── vite-env.d.ts            # Vite env types
│   └── example.ts               # Example usage script
│
├── .editorconfig                # Editor configuration
├── .eslintrc.cjs                # ESLint configuration
├── .gitignore                   # Git ignore rules
├── .prettierrc                  # Prettier configuration
├── .prettierignore              # Prettier ignore rules
├── CHANGELOG.md                 # Version history
├── CONTRIBUTING.md              # Contribution guidelines
├── LICENSE                      # MIT License
├── README.md                    # Main documentation
├── index.html                   # HTML entry point
├── package.json                 # Dependencies & scripts
├── postcss.config.js            # PostCSS config
├── tailwind.config.js           # Tailwind CSS config
├── tsconfig.json                # TypeScript config
├── tsconfig.node.json           # TypeScript config (Node)
└── vite.config.ts               # Vite configuration
```

## Key Directories

### `/src/components`

React components for the UI. Each component is self-contained and follows React best practices.

### `/src/config`

Configuration files for the application, including contract addresses and network settings.

### `/src/lib`

Core business logic for Account Abstraction and Aave interactions.

### `/src/contracts`

Contract ABIs (Application Binary Interfaces) for interacting with smart contracts.

## Configuration Files

- **tsconfig.json**: TypeScript compiler options
- **vite.config.ts**: Vite build tool configuration
- **tailwind.config.js**: Tailwind CSS customization
- **package.json**: Project dependencies and scripts

## Environment Files

- **.env.example**: Template for environment variables
- **.env**: Your local environment variables (gitignored)

## Documentation Files

- **README.md**: Main project documentation
- **CONTRIBUTING.md**: How to contribute
- **CHANGELOG.md**: Version history
- **LICENSE**: MIT License

## Development Tools

- **ESLint**: Code linting
- **Prettier**: Code formatting
- **TypeScript**: Type safety
- **Vite**: Fast build tool
