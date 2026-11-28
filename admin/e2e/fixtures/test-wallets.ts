/**
 * E2E Test Wallet configuration for Solana Devnet.
 *
 * In CI, these are injected from GitHub Secrets as environment variables.
 * For local development, create a `.env` file and use the helper functions below.
 *
 * Each wallet should be pre-funded with SOL (via `solana airdrop`) and USDT
 * (via the devnet USDT mint or a custom test mint).
 */

export interface TestWallet {
  /** Human-readable label */
  label: string;
  /** Role in the platform */
  role: 'governance' | 'operations' | 'treasury' | 'investor';
  /** Base58-encoded private key OR JSON keypair array */
  keypair: string | number[];
  /** Corresponding Solana public key */
  publicKey: string;
  /** Expected SOL balance for airdrop checks */
  expectedSolBalance: number;
  /** Expected USDT balance for investment checks */
  expectedUsdtBalance: number;
}

export interface TestWallets {
  governance: TestWallet;
  operations: TestWallet;
  treasury: TestWallet;
  investor1: TestWallet;
  investor2: TestWallet;
  investor3: TestWallet;
}

/**
 * Default test wallets for devnet.
 *
 * IMPORTANT: In production/CI, these must come from environment variables.
 * The placeholder addresses below must be replaced with real funded wallets.
 */
export function getTestWallets(): TestWallets {
  return {
    governance: {
      label: 'Platform Governance',
      role: 'governance',
      keypair: process.env.GOVERNANCE_WALLET_KEYPAIR || 'PLACEHOLDER_GOVERNANCE_KEYPAIR',
      publicKey: process.env.GOVERNANCE_WALLET_PUBKEY || 'Gov111111111111111111111111111111111111111',
      expectedSolBalance: 10,
      expectedUsdtBalance: 1_000_000_000, // 1B USDT
    },
    operations: {
      label: 'Platform Operations',
      role: 'operations',
      keypair: process.env.OPERATIONS_WALLET_KEYPAIR || 'PLACEHOLDER_OPERATIONS_KEYPAIR',
      publicKey: process.env.OPERATIONS_WALLET_PUBKEY || 'Ops111111111111111111111111111111111111111',
      expectedSolBalance: 5,
      expectedUsdtBalance: 500_000_000,
    },
    treasury: {
      label: 'Platform Treasury',
      role: 'treasury',
      keypair: process.env.TREASURY_WALLET_KEYPAIR || 'PLACEHOLDER_TREASURY_KEYPAIR',
      publicKey: process.env.TREASURY_WALLET_PUBKEY || 'Trs111111111111111111111111111111111111111',
      expectedSolBalance: 5,
      expectedUsdtBalance: 10_000_000_000, // 10B USDT (for collateral)
    },
    investor1: {
      label: 'Whale Investor',
      role: 'investor',
      keypair: process.env.INVESTOR1_WALLET_KEYPAIR || 'PLACEHOLDER_INVESTOR1_KEYPAIR',
      publicKey: process.env.INVESTOR1_WALLET_PUBKEY || 'Jnv111111111111111111111111111111111111111',
      expectedSolBalance: 3,
      expectedUsdtBalance: 5_000_000_000, // 5B USDT
    },
    investor2: {
      label: 'Retail Investor',
      role: 'investor',
      keypair: process.env.INVESTOR2_WALLET_KEYPAIR || 'PLACEHOLDER_INVESTOR2_KEYPAIR',
      publicKey: process.env.INVESTOR2_WALLET_PUBKEY || 'Jnv222222222222222222222222222222222222222',
      expectedSolBalance: 2,
      expectedUsdtBalance: 1_000_000_000,
    },
    investor3: {
      label: 'Small Investor',
      role: 'investor',
      keypair: process.env.INVESTOR3_WALLET_KEYPAIR || 'PLACEHOLDER_INVESTOR3_WALLET',
      publicKey: process.env.INVESTOR3_WALLET_PUBKEY || 'Jnv333333333333333333333333333333333333333',
      expectedSolBalance: 1,
      expectedUsdtBalance: 100_000_000,
    },
  };
}

/**
 * Get a specific wallet by role or key name.
 * Supports both role-based lookup ('governance', 'investor') and
 * key-name-based lookup ('investor1', 'investor2', 'investor3').
 */
export function getWalletByRole(
  wallets: TestWallets,
  roleOrKey: TestWallet['role'] | keyof TestWallets
): TestWallet {
  // Try by key name first (e.g., 'investor1', 'investor2')
  if (roleOrKey in wallets) {
    return wallets[roleOrKey as keyof TestWallets];
  }
  // Fall back to role-based lookup
  const wallet = Object.values(wallets).find(w => w.role === roleOrKey);
  if (!wallet) throw new Error(`No wallet found for role/key: ${roleOrKey}`);
  return wallet;
}
