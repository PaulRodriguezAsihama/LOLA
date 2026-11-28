import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {SolanaProject} from '../models';
import {SolanaProjectRepository} from '../repositories';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';

export type BuildMintTxInput = {
  projectId: string;
  /** base58 public key of a mint keypair generated client-side by the admin. */
  mintAddress: string;
  /** Wallet that will sign the transaction, pay fees and hold the supply. */
  authority: string;
  decimals: number;
  /** Supply in smallest units, as an integer string to avoid precision loss. */
  supplyRaw: string;
};

export type BuildMintTxResult = {
  txData: string;
  mint: string;
  authority: string;
  decimals: number;
  supplyRaw: string;
};

/**
 * Creates the real SPL Token mint for a memecoin.
 *
 * Security model: the backend NEVER holds the mint keypair. The admin's wallet
 * generates it in the browser, and Phantom signs the transaction. This keeps
 * token issuance under the admin's sole control.
 */
@injectable({scope: BindingScope.TRANSIENT})
export class SolanaMintService {
  constructor(
    @repository(SolanaProjectRepository)
    private solanaProjectRepository: SolanaProjectRepository,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
  ) {}

  private projectOrFail(projectId: string): Promise<SolanaProject> {
    return this.solanaProjectRepository.findOne({where: {projectId}}).then(project => {
      if (!project) {
        throw new Error(`Project "${projectId}" not found`);
      }
      return project;
    });
  }

  /**
   * Build the unsigned mint-creation transaction for a project.
   */
  async buildMintTx(input: BuildMintTxInput): Promise<BuildMintTxResult> {
    if (!this.anchorClient) {
      throw new Error(
        'On-chain transaction building is not available (Solana RPC not configured)',
      );
    }

    const project = await this.projectOrFail(input.projectId);

    if (!input.mintAddress?.trim()) {
      throw new Error('mintAddress is required');
    }
    if (!input.authority?.trim()) {
      throw new Error('authority wallet is required');
    }

    // The mint must be created by (and belong to) the project's authority,
    // otherwise the campaign program would hold a token nobody can mint for.
    if (input.authority.trim() !== project.authority) {
      throw new Error(
        `authority "${input.authority}" does not match the project's authority "${project.authority}"`,
      );
    }

    if (project.status === 'closed') {
      throw new Error(`Project "${project.projectId}" is closed and cannot issue a token`);
    }

    // Guard against double issuance: if a real mint is already recorded, refuse.
    const meta = (project.metadata as Record<string, any>) ?? {};
    if (meta.onChainMint?.mint) {
      throw new Error(
        `Project "${project.projectId}" already has an on-chain mint: ${meta.onChainMint.mint}`,
      );
    }

    const txData = await this.anchorClient.buildCreateMintTx(
      input.mintAddress.trim(),
      input.authority.trim(),
      input.decimals,
      input.supplyRaw,
    );

    return {
      txData,
      mint: input.mintAddress.trim(),
      authority: input.authority.trim(),
      decimals: input.decimals,
      supplyRaw: input.supplyRaw,
    };
  }

  /**
   * Record the mint that the admin's wallet created on-chain.
   * Called after Phantom signed and confirmed the transaction.
   */
  async confirmMint(
    projectId: string,
    input: {mint: string; txSignature: string; mintAuthority?: string},
  ): Promise<SolanaProject> {
    const project = await this.projectOrFail(projectId);

    if (!input.mint?.trim()) {
      throw new Error('mint is required');
    }
    if (!input.txSignature?.trim()) {
      throw new Error('txSignature is required');
    }

    const meta = (project.metadata as Record<string, any>) ?? {};
    if (meta.onChainMint?.mint && meta.onChainMint.mint !== input.mint.trim()) {
      throw new Error(
        `Project already recorded a different mint (${meta.onChainMint.mint}). Refusing to overwrite.`,
      );
    }

    await this.solanaProjectRepository.updateById(project.id, {
      metadata: {
        ...meta,
        onChainMint: {
          mint: input.mint.trim(),
          txSignature: input.txSignature.trim(),
          mintAuthority: input.mintAuthority?.trim(),
          decimals: project.decimals,
          supply: project.supply,
          cluster: this.cluster,
          confirmedAt: new Date().toISOString(),
        },
      },
    });

    return this.projectOrFail(projectId);
  }

  private get cluster(): string {
    return process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';
  }
}