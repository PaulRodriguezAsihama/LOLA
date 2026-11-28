/**
 * Test helpers and fixtures for Solana mock tests.
 * Contains seed constants from Rust source (state.rs) for cross-validation
 * and expected PDA values for known inputs.
 */
import { PublicKey } from '@solana/web3.js';
import { CATTLE_PROGRAM_ID, SEEDS } from '../../../backend/src/solana/constants';

const PROGRAM_ID = new PublicKey(CATTLE_PROGRAM_ID);

/**
 * Seed constants as defined in Rust:
 *   solana/programs/cattle_platform/src/state.rs
 * Used to verify the TypeScript SEEDS object matches.
 */
export const RUST_SEEDS = {
  PLATFORM_SEED: 'platform_registry',
  POLICY_SEED: 'policy_registry',
  TEMPLATE_SEED: 'template_registry',
  PROJECT_SEED: 'project',
  MINT_SEED: 'mint',
  METADATA_SEED: 'metadata',
  CAMPAIGN_SEED: 'campaign',
  CAMPAIGN_POLICY_SEED: 'campaign_policy',
  VAULT_SEED: 'vault',
  VAULT_AUTHORITY_SEED: 'vault_authority',
  STATS_SEED: 'stats',
  POSITION_SEED: 'position',
  CLAIM_SEED: 'claim',
  SCHEDULE_SEED: 'schedule',
  SCHEDULE_CLAIM_SEED: 'schedule_claim',
  VESTING_SEED: 'vesting',
  VESTING_STATE_SEED: 'vesting_state',
} as const;

/**
 * Verify that the TypeScript SEEDS object matches the Rust seed constants.
 */
export const SEED_VALIDATION: Record<string, { ts: string | undefined; rust: string }> = {
  PLATFORM_SEED: { ts: SEEDS.platform, rust: RUST_SEEDS.PLATFORM_SEED },
  POLICY_SEED: { ts: SEEDS.policy, rust: RUST_SEEDS.POLICY_SEED },
  TEMPLATE_SEED: { ts: SEEDS.template, rust: RUST_SEEDS.TEMPLATE_SEED },
  PROJECT_SEED: { ts: SEEDS.project, rust: RUST_SEEDS.PROJECT_SEED },
  MINT_SEED: { ts: SEEDS.mint, rust: RUST_SEEDS.MINT_SEED },
  METADATA_SEED: { ts: SEEDS.metadata, rust: RUST_SEEDS.METADATA_SEED },
  CAMPAIGN_SEED: { ts: SEEDS.campaign, rust: RUST_SEEDS.CAMPAIGN_SEED },
  CAMPAIGN_POLICY_SEED: { ts: SEEDS.campaignPolicy, rust: RUST_SEEDS.CAMPAIGN_POLICY_SEED },
  VAULT_SEED: { ts: SEEDS.vault, rust: RUST_SEEDS.VAULT_SEED },
  VAULT_AUTHORITY_SEED: { ts: SEEDS.vaultAuthority, rust: RUST_SEEDS.VAULT_AUTHORITY_SEED },
  STATS_SEED: { ts: SEEDS.stats, rust: RUST_SEEDS.STATS_SEED },
  POSITION_SEED: { ts: SEEDS.position, rust: RUST_SEEDS.POSITION_SEED },
  CLAIM_SEED: { ts: SEEDS.claim, rust: RUST_SEEDS.CLAIM_SEED },
  SCHEDULE_SEED: { ts: SEEDS.schedule, rust: RUST_SEEDS.SCHEDULE_SEED },
  SCHEDULE_CLAIM_SEED: { ts: SEEDS.scheduleClaim, rust: RUST_SEEDS.SCHEDULE_CLAIM_SEED },
  VESTING_SEED: { ts: SEEDS.vesting, rust: RUST_SEEDS.VESTING_SEED },
  VESTING_STATE_SEED: { ts: SEEDS.vestingState, rust: RUST_SEEDS.VESTING_STATE_SEED },
};

/**
 * Compute a PDA address for given seeds (replicates findPda in pda.ts).
 */
export function computePda(seeds: Buffer[]): string {
  const [addr] = PublicKey.findProgramAddressSync(seeds, PROGRAM_ID);
  return addr.toBase58();
}

/**
 * Test fixtures — deterministic, reproducible values.
 */
export const FIXTURES = {
  CAMPAIGN_ID: 'test-campaign-1',
  PROJECT_ID: 'test-project-1',
  TEMPLATE_ID: 1,
  POLICY_ID: 1,
  POLICY_VERSION: 1,
  INVESTOR: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
  SCHEDULE_INDEX: 0,
  AMOUNT_USDT: 100_000,
  TOTAL_RAISED: 1_000_000,
  CAPITAL_PCT: 500,
  INTEREST_PCT: 1500,
} as const;
