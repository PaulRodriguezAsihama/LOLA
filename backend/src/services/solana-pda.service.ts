import {BindingScope, injectable} from '@loopback/core';
import {createHash} from 'crypto';
import {
  deriveProjectPda as realProjectPda,
  deriveCampaignPda as realCampaignPda,
  deriveInvestorPositionPda as realPositionPda,
  deriveMintPda,
  deriveMetadataPda,
  deriveVaultPda,
  deriveStatsPda,
  deriveVestingPda,
  deriveSchedulePda,
  deriveScheduleClaimPda,
} from '../solana/pda';

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaPdaService {
  /**
   * Deterministic logical id (DB key / audit id). NOT a chain address.
   * Kept for txId / investmentId / depositId / campaignId uniqueness.
   */
  deriveDeterministicId(namespace: string, seeds: Array<string | number>): string {
    if (!namespace || !namespace.trim()) {
      throw new Error('Namespace is required to derive deterministic IDs');
    }

    if (!seeds.length) {
      throw new Error('At least one seed is required to derive deterministic IDs');
    }

    const normalizedNamespace = this.normalizeSeed(namespace);
    const normalizedSeeds = seeds.map(seed => this.normalizeSeed(String(seed)));
    const payload = [normalizedNamespace, ...normalizedSeeds].join('::');
    const digest = createHash('sha256').update(payload).digest('hex');

    const id = `${normalizedNamespace}_${digest}`;
    // Solana PDA seed limit is 32 bytes per seed. Since this deterministic
    // ID is used as a raw string seed on-chain (via as_bytes()), it must
    // not exceed 32 characters. Truncate the hex digest portion while
    // keeping the human-readable namespace prefix.
    const MAX_ID_LENGTH = 32;
    if (id.length > MAX_ID_LENGTH) {
      const prefixLen = normalizedNamespace.length + 1; // namespace + '_'
      const maxHex = MAX_ID_LENGTH - prefixLen;
      return `${normalizedNamespace}_${digest.slice(0, maxHex)}`;
    }
    return id;
  }

  // --- Real Solana PDAs (mirror programs/cattle_platform/src/state.rs) ---

  deriveProjectPda(projectId: string): string {
    return realProjectPda(projectId);
  }

  deriveCampaignPda(_projectId: string, campaignId: string): string {
    return realCampaignPda(campaignId);
  }

  deriveInvestorPositionPda(campaignId: string, investorWallet: string): string {
    return realPositionPda(campaignId, investorWallet);
  }

  deriveMintPda(projectId: string): string {
    return deriveMintPda(projectId);
  }

  deriveMetadataPda(projectId: string): string {
    return deriveMetadataPda(projectId);
  }

  deriveVaultPda(campaignId: string): string {
    return deriveVaultPda(campaignId);
  }

  deriveStatsPda(campaignId: string): string {
    return deriveStatsPda(campaignId);
  }

  deriveVestingPda(campaignId: string, investorWallet: string): string {
    return deriveVestingPda(campaignId, investorWallet);
  }

  deriveSchedulePda(campaignId: string, index: number): string {
    return deriveSchedulePda(campaignId, index);
  }

  deriveScheduleClaimPda(campaignId: string, investorWallet: string, index: number): string {
    return deriveScheduleClaimPda(campaignId, investorWallet, index);
  }

  private normalizeSeed(value: string): string {
    const normalized = value.trim().toLowerCase();

    if (!normalized) {
      throw new Error('Seeds cannot be empty after normalization');
    }

    return normalized;
  }
}
