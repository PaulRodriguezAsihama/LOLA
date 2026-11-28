/**
 * Global setup for E2E tests.
 * Runs ONCE before all test scenarios.
 *
 * Responsibilities:
 * - Verify environment variables are set
 * - Check Solana devnet connectivity
 * - Ensure Anchor program is deployed
 * - Verify pre-funded wallets have sufficient balances
 * - Initialize platform registry if needed
 * - Create policy registry entries
 * - Register campaign templates
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { getConnection, getSolBalance } from './solana/wallet-helper';
import { getTestWallets, TestWallets } from './fixtures/test-wallets';
import { loginAsSuperAdmin } from './api/auth.api';
import { registerDefaultTemplate } from './api/template.api';
import { PLATFORM_CONFIG, CAMPAIGN_TEMPLATE, POLICY_CONFIG } from './fixtures/test-data';

async function globalSetup() {
  console.log('=== E2E Global Setup ===');
  console.log(`Date: ${new Date().toISOString()}`);

  // 1. Verify environment
  verifyEnvironment();

  // 2. Check Solana connectivity
  const connection = getConnection();
  await checkSolanaConnection(connection);

  // 3. Verify Anchor program deployment
  const programId = process.env.ANCHOR_PROGRAM_ID;
  if (!programId) {
    console.warn('[Setup] WARNING: ANCHOR_PROGRAM_ID not set. On-chain assertions will be skipped.');
  } else {
    await verifyProgramDeployment(connection, programId);
  }

  // 4. Verify test wallets
  const wallets = getTestWallets();
  await verifyWalletBalances(connection, wallets);

  // 5. Backend health check & platform initialization
  await initializeBackend();

  console.log('=== E2E Global Setup Complete ===');
}

function verifyEnvironment(): void {
  const requiredVars = [
    'ADMIN_URL',
    'BACKEND_URL',
    'SOLANA_DEVNET_RPC',
  ];

  const missing = requiredVars.filter(v => !process.env[v]);
  if (missing.length > 0) {
    console.warn(`[Setup] Missing env vars: ${missing.join(', ')}. Using defaults.`);
  }

  console.log('[Setup] Admin URL:', process.env.ADMIN_URL || 'http://localhost:3000');
  console.log('[Setup] Backend URL:', process.env.BACKEND_URL || 'http://localhost:5011');
  console.log('[Setup] Solana RPC:', process.env.SOLANA_DEVNET_RPC || 'https://api.devnet.solana.com');
}

async function checkSolanaConnection(connection: Connection): Promise<void> {
  try {
    const version = await connection.getVersion();
    console.log('[Setup] Solana connected:', JSON.stringify(version));

    const slot = await connection.getSlot();
    console.log('[Setup] Current slot:', slot);
  } catch (error: any) {
    console.error('[Setup] FAILED: Cannot connect to Solana:', error.message);
    throw new Error(`Solana connection failed: ${error.message}`);
  }
}

async function verifyProgramDeployment(connection: Connection, programId: string): Promise<void> {
  try {
    const pubkey = new PublicKey(programId);
    const accountInfo = await connection.getAccountInfo(pubkey);
    if (!accountInfo) {
      throw new Error(`Program ${programId} not found on devnet. Deploy first.`);
    }
    console.log(`[Setup] Anchor program verified: ${programId}`);
    console.log(`[Setup] Program data size: ${accountInfo.data.length} bytes`);
  } catch (error: any) {
    console.error('[Setup] FAILED: Program verification error:', error.message);
    throw error;
  }
}

async function verifyWalletBalances(connection: Connection, wallets: TestWallets): Promise<void> {
  for (const [key, wallet] of Object.entries(wallets)) {
    try {
      const pubkey = new PublicKey(wallet.publicKey);
      const balance = await getSolBalance(connection, pubkey);
      console.log(`[Setup] Wallet ${key} (${wallet.label}): ${balance} SOL`);

      if (balance < wallet.expectedSolBalance * 0.5) {
        console.warn(
          `[Setup] WARNING: ${key} wallet has low balance (${balance} SOL). ` +
          `Expected >= ${wallet.expectedSolBalance} SOL. Run: solana airdrop 2 ${wallet.publicKey} --url devnet`
        );
      }
    } catch (error: any) {
      console.warn(`[Setup] WARNING: Cannot check balance for ${key}: ${error.message}`);
    }
  }
}

async function initializeBackend(): Promise<void> {
  try {
    // Login with admin credentials to get a JWT token
    const auth = await loginAsSuperAdmin();
    console.log(`[Setup] Backend auth OK (admin token obtained)`);

    // Register the E2E campaign template
    await registerDefaultTemplate(auth.token);
  } catch (error: any) {
    console.error('[Setup] Backend initialization failed:', error.message);
    console.warn('[Setup] Tests may fail if backend is not running with required setup.');
  }
}

export default globalSetup;
