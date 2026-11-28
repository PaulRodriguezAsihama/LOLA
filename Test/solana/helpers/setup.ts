/**
 * Test setup helpers for on-chain integration tests.
 * Provides Anchor provider, keypair loading, airdrops, and test environment
 * configuration that mirrors `solana/programs/cattle_platform/src/lib.rs`.
 *
 * Run with:
 *   anchor test                     # uses localnet
 *   npx mocha -r ts-node/register 'tests/integration/**/*.test.ts' --timeout 60000
 */

import { Keypair, Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { resolve } from 'path';
import { readFileSync } from 'fs';
import { CATTLE_PROGRAM_ID, SEEDS } from '../../../../backend/src/solana/constants';
import {
  derivePlatformPda,
  deriveCampaignPda,
  deriveVaultPda,
  deriveSchedulePda,
  deriveScheduleClaimPda,
  deriveInvestorPositionPda,
  deriveVestingStatePda,
  deriveStatsPda,
  deriveProjectPda,
  deriveMintPda,
  deriveTemplatePda,
  derivePolicyPda,
} from '../../../../backend/src/solana/pda';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_RPC_URL = process.env.ANCHOR_PROVIDER_URL || 'http://127.0.0.1:8899';
const ANCHOR_WALLET = process.env.ANCHOR_WALLET || '/root/.config/solana/id.json';

// Deterministic test fixtures
export const TEST_NET = {
  PROGRAM_ID: new PublicKey(CATTLE_PROGRAM_ID),
  RPC_URL: DEFAULT_RPC_URL,
  CAMPAIGN_ID: 'schedule-test-campaign',
  PROJECT_ID: 'schedule-test-project',
  TEMPLATE_ID: 42,
  POLICY_ID: 100,
  POLICY_VERSION: 1,
  INVESTOR1: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
  INVESTOR2: 'Jnv222222222222222222222222222222222222222',
  SCHEDULE_INDEX: 0,
  FUNDING_GOAL: 1_000_000,
  MIN_FUNDING_GOAL: 750_000,
  SCHEDULE_CAPITAL_PCT: 500,
  SCHEDULE_INTEREST_PCT: 1500,
  INVESTMENT_AMOUNT_1: 600_000,
  INVESTMENT_AMOUNT_2: 400_000,
} as const;

// ---------------------------------------------------------------------------
// Keypair management
// ---------------------------------------------------------------------------

export function loadKeypair(path: string = ANCHOR_WALLET): Keypair {
  const secret = JSON.parse(readFileSync(path, 'utf8'));
  const secretKeyUint8 = Uint8Array.from(secret);
  return Keypair.fromSecretKey(secretKeyUint8);
}

export function loadPayerKeypair(): Keypair {
  return loadKeypair(process.env.ANCHOR_WALLET || '/root/.config/solana/id.json');
}

// ---------------------------------------------------------------------------
// Connection & airdrops
// ---------------------------------------------------------------------------

export function getProviderConnection(): Connection {
  return new Connection(TEST_NET.RPC_URL, {
    commitment: 'confirmed',
    confirmTransaction: { skipPreflight: false },
  });
}

export async function airdropSol(
  connection: Connection,
  pubkey: PublicKey,
  amount: number = 2,
): Promise<string> {
  const signature = await connection.requestAirdrop(
    pubkey,
    amount * LAMPORTS_PER_SOL,
  );
  await connection.confirmTransaction(signature, 'confirmed');
  console.log(`[setup] Airdropped ${amount} SOL to ${pubkey.toBase58()}`);
  return signature;
}

export async function ensureFunded(
  connection: Connection,
  pubkey: PublicKey,
  minBalance: number = 2,
): Promise<void> {
  const balance = await connection.getBalance(pubkey);
  const minLamports = minBalance * LAMPORTS_PER_SOL;
  if (balance < minLamports) {
    await airdropSol(connection, pubkey, Math.ceil((minLamports - balance) / LAMPORTS_PER_SOL) + 1);
  }
}

// ---------------------------------------------------------------------------
// PDA verification
// ---------------------------------------------------------------------------

export function verifyPdaConsistency(): {
  platformPda: string;
  campaignPda: string;
  vaultPda: string;
  schedulePda: string;
  scheduleClaimPda: string;
  positionPda: string;
  vestingStatePda: string;
  statsPda: string;
} {
  const platformPda = derivePlatformPda();
  const campaignPda = deriveCampaignPda(TEST_NET.CAMPAIGN_ID);
  const vaultPda = deriveVaultPda(TEST_NET.CAMPAIGN_ID);
  const schedulePda = deriveSchedulePda(TEST_NET.CAMPAIGN_ID, TEST_NET.SCHEDULE_INDEX);
  const scheduleClaimPda = deriveScheduleClaimPda(TEST_NET.CAMPAIGN_ID, TEST_NET.INVESTOR1, TEST_NET.SCHEDULE_INDEX);
  const positionPda = deriveInvestorPositionPda(TEST_NET.CAMPAIGN_ID, TEST_NET.INVESTOR1);
  const vestingStatePda = deriveVestingStatePda(TEST_NET.CAMPAIGN_ID, TEST_NET.INVESTOR1);
  const statsPda = deriveStatsPda(TEST_NET.CAMPAIGN_ID);

  // Verify all PDAs are valid base58 addresses
  const pdas = [
    platformPda, campaignPda, vaultPda, schedulePda,
    scheduleClaimPda, positionPda, vestingStatePda, statsPda,
  ];

  for (const pda of pdas) {
    if (!PublicKey.isOnCurve(new PublicKey(pda).toBuffer())) {
      throw new Error(`Invalid PDA derived: ${pda}`);
    }
  }

  return {
    platformPda,
    campaignPda,
    vaultPda,
    schedulePda,
    scheduleClaimPda,
    positionPda,
    vestingStatePda,
    statsPda,
  };
}

// ---------------------------------------------------------------------------
// Test fixture data
// ---------------------------------------------------------------------------

export function createCampaignFixture() {
  return {
    campaignId: TEST_NET.CAMPAIGN_ID,
    projectId: TEST_NET.PROJECT_ID,
    templateId: TEST_NET.TEMPLATE_ID,
    name: 'Schedule Test Campaign',
    fundingGoal: TEST_NET.FUNDING_GOAL,
    minFundingGoal: TEST_NET.MIN_FUNDING_GOAL,
    startDate: Math.floor(Date.now() / 1000) - 86400,
    endDate: Math.floor(Date.now() / 1000) + 7 * 86400,
    authority: TEST_NET.INVESTOR1,
    platformId: 'cattle-token-platform-test',
    collateralAmount: Math.floor(TEST_NET.FUNDING_GOAL * 0.1),
    tokenPrice: 1,
    collateralMint: 'USDT111111111111111111111111111111111111111',
  };
}

export function createScheduleFixture(index: number = 0) {
  const endDate = Math.floor(Date.now() / 1000) + 7 * 86400;
  return {
    campaignId: TEST_NET.CAMPAIGN_ID,
    index,
    paymentTimestamp: endDate + (index + 1) * 30 * 86400,
    capitalPercentage: TEST_NET.SCHEDULE_CAPITAL_PCT,
    interestPercentage: TEST_NET.SCHEDULE_INTEREST_PCT,
  };
}

export function calculateExpectedPayout(
  positionAmount: number,
  capitalPct: number,
  interestPct: number,
): number {
  const totalPct = capitalPct + interestPct;
  return Math.floor((positionAmount * totalPct) / 10000);
}

// ---------------------------------------------------------------------------
// Module export alias for convenience
// ---------------------------------------------------------------------------

export const setup = {
  TEST_NET,
  loadPayerKeypair,
  getProviderConnection,
  airdropSol,
  ensureFunded,
  verifyPdaConsistency,
  createCampaignFixture,
  createScheduleFixture,
  calculateExpectedPayout,
};
