/**
 * PDA (Program Derived Address) helper for E2E tests.
 *
 * Mirrors the backend's pda.ts EXACTLY, using real Solana
 * PublicKey.findProgramAddressSync() with the same seeds and program ID.
 *
 * @see backend/src/solana/pda.ts
 * @see solana/programs/cattle_platform/src/state.rs
 */
import {PublicKey} from '@solana/web3.js';

// Must match backend/src/solana/constants.ts
export const CATTLE_PROGRAM_ID = 'EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd';
const PROGRAM_ID = new PublicKey(CATTLE_PROGRAM_ID);

const SEEDS = {
  platform: 'platform_registry',
  policy: 'policy_registry',
  template: 'template_registry',
  project: 'project',
  mint: 'mint',
  metadata: 'metadata',
  campaign: 'campaign',
  campaignPolicy: 'campaign_policy',
  vault: 'vault',
  stats: 'stats',
  position: 'position',
  claim: 'claim',
  schedule: 'schedule',
  scheduleClaim: 'schedule_claim',
  vesting: 'vesting',
  vestingState: 'vesting_state',
} as const;

function buf(s: string): Buffer {
  return Buffer.from(s, 'utf8');
}

function u32le(n: number): Buffer {
  const a = new Uint32Array([n]);
  return Buffer.from(a.buffer);
}

/** Returns the base58 PDA address for the given seed parts. */
export function findPda(seeds: Buffer[]): string {
  const [addr] = PublicKey.findProgramAddressSync(seeds, PROGRAM_ID);
  return addr.toBase58();
}

/** 32-byte pubkey buffer from a base58 wallet string. */
function pubkeyBuf(wallet: string): Buffer {
  return new PublicKey(wallet).toBuffer();
}

// ── Platform ──

export function derivePlatformPda(): string {
  return findPda([buf(SEEDS.platform)]);
}

// ── Policy ──

export function derivePolicyPda(policyId: number, version: number): string {
  return findPda([buf(SEEDS.policy), u32le(policyId), u32le(version)]);
}

export function derivePolicyRegistryPda(): string {
  return findPda([buf(SEEDS.policy)]);
}

// ── Template ──

export function deriveTemplatePda(templateId: number): string {
  return findPda([buf(SEEDS.template), u32le(templateId)]);
}

export function deriveTemplateRegistryPda(): string {
  return findPda([buf(SEEDS.template)]);
}

// ── Project ──

export function deriveProjectPda(projectId: string): string {
  return findPda([buf(SEEDS.project), buf(projectId)]);
}

export function deriveMintPda(projectId: string): string {
  return findPda([buf(SEEDS.mint), buf(projectId)]);
}

export function deriveMetadataPda(projectId: string): string {
  return findPda([buf(SEEDS.metadata), buf(projectId)]);
}

// ── Campaign ──

export function deriveCampaignPda(campaignId: string): string {
  return findPda([buf(SEEDS.campaign), buf(campaignId)]);
}

export function deriveVaultPda(campaignId: string): string {
  return findPda([buf(SEEDS.vault), buf(campaignId)]);
}

export function deriveStatsPda(campaignId: string): string {
  return findPda([buf(SEEDS.stats), buf(campaignId)]);
}

export function deriveSchedulePda(campaignId: string, index: number): string {
  return findPda([buf(SEEDS.schedule), buf(campaignId), u32le(index)]);
}

// ── Investor ──

export function deriveInvestorPositionPda(campaignId: string, investor: string): string {
  return findPda([buf(SEEDS.position), buf(campaignId), pubkeyBuf(investor)]);
}

export function deriveVestingPda(campaignId: string, investor: string): string {
  return findPda([buf(SEEDS.vesting), buf(campaignId), pubkeyBuf(investor)]);
}

export function deriveVestingStatePda(campaignId: string, investor: string): string {
  return findPda([buf(SEEDS.vestingState), buf(campaignId), pubkeyBuf(investor)]);
}

export function deriveScheduleClaimPda(campaignId: string, investor: string, index: number): string {
  return findPda([buf(SEEDS.scheduleClaim), buf(campaignId), pubkeyBuf(investor), u32le(index)]);
}
