// @ts-nocheck
// Real Solana PDA derivation. Mirrors the seeds in
// programs/cattle_platform/src/state.rs. Uses @solana/web3.js.
import { PublicKey } from '@solana/web3.js';
import { CATTLE_PROGRAM_ID, SEEDS } from './constants';

const PROGRAM_ID = new PublicKey(CATTLE_PROGRAM_ID);

function buf(s: string): Buffer {
  return Buffer.from(s);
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

/** 32-byte pubkey buffer from a base58 wallet string (matches Rust Pubkey.as_ref()). */
function pubkeyBuf(wallet: string): Buffer {
  return new PublicKey(wallet).toBuffer();
}

export function derivePlatformPda(): string {
  return findPda([buf(SEEDS.platform)]);
}
export function derivePolicyPda(policyId: number, version: number): string {
  return findPda([buf(SEEDS.policy), u32le(policyId), u32le(version)]);
}
export function derivePolicyRegistryPda(): string {
  return findPda([buf(SEEDS.policy)]);
}
export function deriveTemplatePda(templateId: number): string {
  return findPda([buf(SEEDS.template), u32le(templateId)]);
}
export function deriveTemplateRegistryPda(): string {
  return findPda([buf(SEEDS.template)]);
}
export function deriveProjectPda(projectId: string): string {
  return findPda([buf(SEEDS.project), buf(projectId)]);
}
export function deriveMintPda(projectId: string): string {
  return findPda([buf(SEEDS.mint), buf(projectId)]);
}
export function deriveMetadataPda(projectId: string): string {
  return findPda([buf(SEEDS.metadata), buf(projectId)]);
}
export function deriveCampaignPda(campaignId: string): string {
  return findPda([buf(SEEDS.campaign), buf(campaignId)]);
}
export function deriveVaultPda(campaignId: string): string {
  return findPda([buf(SEEDS.vault), buf(campaignId)]);
}

export function deriveVaultAuthorityPda(campaignId: string): string {
  return findPda([buf(SEEDS.vaultAuthority), buf(campaignId)]);
}
export function deriveStatsPda(campaignId: string): string {
  return findPda([buf(SEEDS.stats), buf(campaignId)]);
}
export function deriveSchedulePda(campaignId: string, index: number): string {
  return findPda([buf(SEEDS.schedule), buf(campaignId), u32le(index)]);
}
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
