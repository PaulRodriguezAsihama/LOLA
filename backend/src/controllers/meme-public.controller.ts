import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {get, HttpErrors, param, post, requestBody} from '@loopback/rest';
import {
  SolanaCampaignRepository,
  SolanaCollateralRepository,
  SolanaInvestmentRepository,
  SolanaProjectRepository,
  SolanaTxRepository,
} from '../repositories';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';
import {SolanaInvestmentService} from '../services/solana-investment.service';
import {deriveCampaignPda} from '../solana/pda';
import {PublicKey} from '@solana/web3.js';
import * as anchor from '@coral-xyz/anchor';

export type MemeTokenSummary = {
  slug: string;
  symbol: string;
  name: string;
  mint: string;
  projectId: string;
  projectPda: string;
  campaignId: string | null;
  campaignPda: string | null;
  vaultPda: string | null;
  state: string | null;
  startDate: string | null;
  endDate: string | null;
  durationDays: number | null;
  supply: number;
  decimals: number;
  fundingGoal: number | null;
  minFundingGoal: number | null;
  totalRaised: number;
  totalCollateral: number;
  holders: number;
  investmentsCount: number;
  progressPct: number;
  impliedPrice: number | null;
  displayPrice: string | null;
  authority: string;
  platformId: string;
  tagline: string | null;
  mascotImage: string | null;
  theme: Record<string, unknown> | null;
  socials: Record<string, unknown> | null;
  herd: Record<string, unknown> | null;
  /** Collateral/payment mint used for investments (USDT). Null until configured. */
  collateralMint: string | null;
  cluster: string;
};

const SYMBOL_RE = /^[A-Z0-9]{2,12}$/;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

@authenticate.skip()
@authorize.skip()
export class MemePublicController {
  constructor(
    @repository(SolanaProjectRepository)
    private solanaProjectRepository: SolanaProjectRepository,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @repository(SolanaInvestmentRepository)
    private solanaInvestmentRepository: SolanaInvestmentRepository,
    @repository(SolanaCollateralRepository)
    private solanaCollateralRepository: SolanaCollateralRepository,
    @repository(SolanaTxRepository)
    private solanaTxRepository: SolanaTxRepository,
    @inject('services.SolanaInvestmentService')
    private solanaInvestmentService: SolanaInvestmentService,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
  ) {}

  @get('/public/meme-tokens', {
    summary: 'List public memecoin launch summaries (slug = symbol)',
    responses: {
      '200': {
        description: 'Array of memecoin summaries',
        content: {'application/json': {schema: {type: 'array', items: {type: 'object'}}}},
      },
    },
  })
  async list(): Promise<MemeTokenSummary[]> {
    const projects = await this.solanaProjectRepository.find({
      order: ['createdAt DESC'],
      limit: 100,
    });
    const memes = projects.filter(p => {
      const meta = asRecord((p as {metadata?: unknown}).metadata);
      // Prefer explicit meme kind; fall back to any project so legacy VACA rows still resolve.
      return !meta || meta['kind'] === undefined || meta['kind'] === 'meme';
    });
    const summaries: MemeTokenSummary[] = [];
    for (const project of memes.slice(0, 50)) {
      try {
        summaries.push(await this.buildSummary(project.symbol));
      } catch {
        // Skip projects without resolvable state; keep the list best-effort.
      }
    }
    return summaries;
  }

  @get('/public/meme-tokens/{symbol}', {
    summary: 'Get public memecoin launch summary by symbol (slug)',
    responses: {
      '200': {
        description: 'Memecoin summary with campaign progress',
        content: {'application/json': {schema: {type: 'object'}}},
      },
    },
  })
  async getBySymbol(
    @param.path.string('symbol') symbol: string,
  ): Promise<MemeTokenSummary> {
    return this.buildSummary(symbol);
  }

  @post('/public/meme-tokens/{symbol}/build-tx', {
    summary: 'Build an unsigned invest transaction for a Phantom wallet (public)',
    responses: {
      '200': {
        description: 'Base64-encoded unsigned transaction',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                txData: {type: 'string'},
                amount: {type: 'number'},
                tokenMint: {type: 'string'},
                campaignId: {type: 'string'},
              },
            },
          },
        },
      },
    },
  })
  async buildTx(
    @param.path.string('symbol') symbol: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['investor', 'amountUsd'],
            properties: {
              investor: {type: 'string', description: 'Investor wallet address'},
              amountUsd: {type: 'number', description: 'Amount in USD (converted to 6-decimal micro-USDT)'},
            },
          },
        },
      },
    })
    body: {investor: string; amountUsd: number},
  ): Promise<{txData: string; amount: number; tokenMint: string; campaignId: string}> {
    const summary = await this.buildSummary(symbol);
    if (!summary.campaignId) {
      throw new HttpErrors.NotFound(`Memecoin "${symbol}" has no campaign yet`);
    }
    if (summary.state !== 'active') {
      throw new HttpErrors.Conflict(
        `Campaign is "${summary.state ?? 'unknown'}". Investments are only allowed while active.`,
      );
    }
    if (!summary.collateralMint) {
      throw new HttpErrors.UnprocessableEntity(
        'Payment mint is not configured for this memecoin yet',
      );
    }
    if (!body.investor?.trim()) {
      throw new HttpErrors.BadRequest('investor wallet address is required');
    }
    if (!Number.isFinite(body.amountUsd) || body.amountUsd <= 0) {
      throw new HttpErrors.BadRequest('amountUsd must be greater than 0');
    }
    if (!this.anchorClient) {
      throw new HttpErrors.ServiceUnavailable(
        'On-chain transaction building is not available (devnet authority not configured)',
      );
    }

    // Defense-in-depth: verify on-chain state is actually Active
    await this.verifyCampaignActiveOnChain(summary.campaignId);

    const amount = Math.round(body.amountUsd * 10 ** 6);
    const txData = await this.solanaInvestmentService.buildInvestTx(
      summary.campaignId,
      body.investor.trim(),
      amount,
      summary.collateralMint,
    );
    return {txData, amount, tokenMint: summary.collateralMint, campaignId: summary.campaignId};
  }

  @post('/public/meme-tokens/{symbol}/invest', {
    summary: 'Record an investment after the wallet signed+sent the tx (public, signature verified on-chain)',
    responses: {
      '200': {
        description: 'Investment recorded as pending',
        content: {'application/json': {schema: {type: 'object'}}},
      },
    },
  })
  async invest(
    @param.path.string('symbol') symbol: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['investor', 'amountUsd', 'txSignature'],
            properties: {
              investor: {type: 'string', description: 'Investor wallet address'},
              amountUsd: {type: 'number', description: 'Amount in USD (converted to 6-decimal micro-USDT)'},
              txSignature: {type: 'string', description: 'On-chain signature of the sent invest transaction'},
            },
          },
        },
      },
    })
    body: {investor: string; amountUsd: number; txSignature: string},
  ): Promise<object> {
    const summary = await this.buildSummary(symbol);
    if (!summary.campaignId) {
      throw new HttpErrors.NotFound(`Memecoin "${symbol}" has no campaign yet`);
    }
    if (!summary.collateralMint) {
      throw new HttpErrors.UnprocessableEntity(
        'Payment mint is not configured for this memecoin yet',
      );
    }
    if (!body.investor?.trim() || !body.txSignature?.trim()) {
      throw new HttpErrors.BadRequest('investor and txSignature are required');
    }
    if (!Number.isFinite(body.amountUsd) || body.amountUsd <= 0) {
      throw new HttpErrors.BadRequest('amountUsd must be greater than 0');
    }
    if (!this.anchorClient) {
      throw new HttpErrors.ServiceUnavailable(
        'On-chain verification is not available (devnet authority not configured)',
      );
    }

    // ── Trustless check: the signature must exist on-chain, be confirmed
    // without program errors, and involve the investor wallet. Fase 2 should
    // additionally parse the invest instruction data (campaign/amount).
    const parsed = await this.anchorClient.connection.getTransaction(body.txSignature.trim(), {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    });
    if (!parsed || parsed.meta?.err) {
      throw new HttpErrors.BadRequest('Transaction not found or failed on-chain');
    }
    const keys: string[] = [];
    const message = parsed.transaction.message;
    if ('getAccountKeys' in message && typeof message.getAccountKeys === 'function') {
      for (const k of message.getAccountKeys().keySegments().flat()) keys.push(k.toBase58());
    } else {
      const staticKeys = (message as {accountKeys?: {toBase58: () => string}[]}).accountKeys ?? [];
      for (const k of staticKeys) keys.push(k.toBase58());
    }
    if (!keys.includes(body.investor.trim())) {
      throw new HttpErrors.BadRequest('Transaction does not involve the investor wallet');
    }

    const amount = Math.round(body.amountUsd * 10 ** 6);
    const investment = await this.solanaInvestmentService.invest(
      {
        campaignId: summary.campaignId,
        investor: body.investor.trim(),
        amount,
        tokenMint: summary.collateralMint,
        txSignature: body.txSignature.trim(),
        metadata: {source: 'meme-web', symbol: summary.slug},
      },
      undefined,
      body.investor.trim(),
    );
    return investment;
  }

  private async buildSummary(symbol: string): Promise<MemeTokenSummary> {
    const normalized = (symbol ?? '').trim().toUpperCase();
    if (!SYMBOL_RE.test(normalized)) {
      throw new HttpErrors.BadRequest(
        'Invalid meme symbol. Use 2-12 uppercase letters/numbers (e.g. VACA).',
      );
    }

    const candidates = await this.solanaProjectRepository.find({
      where: {symbol: normalized},
      order: ['createdAt DESC'],
    });
    if (candidates.length === 0) {
      throw new HttpErrors.NotFound(`Memecoin "${normalized}" not found`);
    }
    const withMemeKind = candidates.filter(p => {
      const meta = asRecord((p as {metadata?: unknown}).metadata);
      return meta?.['kind'] === 'meme';
    });
    const project = (withMemeKind[0] ?? candidates[0])!;
    const projectMeta = asRecord((project as {metadata?: unknown}).metadata) ?? {};

    const campaigns = await this.solanaCampaignRepository.find({
      where: {projectId: project.projectId},
      order: ['createdAt DESC'],
    });
    const active = campaigns.find(c => c.state === 'active');
    const campaign = active ?? campaigns[0] ?? null;
    const campaignMeta = campaign
      ? (asRecord((campaign as {metadata?: unknown}).metadata) ?? {})
      : {};

    let totalRaised = 0;
    let holders = 0;
    let investmentsCount = 0;
    let totalCollateral = 0;
    let depositCollateralMint: string | null = null;
    if (campaign) {
      const investments = await this.solanaInvestmentRepository.find({
        where: {campaignId: campaign.campaignId, status: 'confirmed'},
      });
      investmentsCount = investments.length;
      totalRaised = investments.reduce((sum, inv) => sum + Number(inv.amount ?? 0), 0);
      holders = new Set(investments.map(inv => inv.investor)).size;

      const deposits = await this.solanaCollateralRepository.find({
        where: {campaignId: campaign.campaignId, status: 'confirmed'},
        order: ['createdAt DESC'],
      });
      totalCollateral = deposits.reduce((sum, d) => sum + Number(d.amount ?? 0), 0);
      depositCollateralMint = deposits[0]?.collateralMint ?? null;
    }

    const supply = Number(project.supply ?? 0);
    const fundingGoal = campaign ? Number(campaign.fundingGoal ?? 0) : null;
    const progressPct =
      fundingGoal && fundingGoal > 0
        ? Math.min(100, Math.round((totalRaised / fundingGoal) * 10000) / 100)
        : 0;
    const impliedPrice = supply > 0 && fundingGoal ? fundingGoal / supply : null;

    let durationDays: number | null = null;
    if (campaign?.startDate && campaign?.endDate) {
      const ms =
        new Date(campaign.endDate).getTime() - new Date(campaign.startDate).getTime();
      if (Number.isFinite(ms) && ms > 0) {
        durationDays = Math.round(ms / 86400000);
      }
    }

    const str = (v: unknown): string | null =>
      typeof v === 'string' && v.trim() ? v : null;

    const collateralMint =
      str(campaignMeta['collateralMint']) ?? depositCollateralMint;

    return {
      slug: normalized,
      symbol: project.symbol,
      name: project.name,
      mint: project.mintPda,
      projectId: project.projectId,
      projectPda: project.projectPda,
      campaignId: campaign?.campaignId ?? null,
      campaignPda: campaign?.campaignPda ?? null,
      vaultPda: campaign?.vaultPda ?? null,
      state: campaign?.state ?? null,
      startDate: campaign?.startDate ? new Date(campaign.startDate).toISOString() : null,
      endDate: campaign?.endDate ? new Date(campaign.endDate).toISOString() : null,
      durationDays,
      supply,
      decimals: Number(project.decimals ?? 6),
      fundingGoal,
      minFundingGoal: campaign?.minFundingGoal != null ? Number(campaign.minFundingGoal) : null,
      totalRaised,
      totalCollateral,
      holders,
      investmentsCount,
      progressPct,
      impliedPrice,
      displayPrice: str(campaignMeta['displayPrice'] ?? projectMeta['displayPrice']),
      authority: project.authority,
      platformId: project.platformId,
      tagline: str(projectMeta['tagline']),
      mascotImage: str(projectMeta['mascotImage']),
      theme: asRecord(projectMeta['theme']),
      socials: asRecord(projectMeta['socials']),
      herd: asRecord(projectMeta['herd'] ?? campaignMeta['herd']),
      collateralMint,
      cluster: process.env.SOLANA_CLUSTER ?? 'devnet',
    };
  }

  /**
   * Verify that the campaign is actually Active on-chain.
   * This is a defense-in-depth check to prevent DB/on-chain drift.
   */
  private async verifyCampaignActiveOnChain(campaignId: string): Promise<void> {
    if (!this.anchorClient) {
      return; // Skip if client not available
    }

    try {
      const campaign = await this.solanaCampaignRepository.findOne({
        where: {campaignId},
      });

      if (!campaign) {
        throw new HttpErrors.NotFound(`Campaign "${campaignId}" not found in DB`);
      }

      const onChainCampaign = await this.anchorClient.fetchCampaign(campaignId);

      // Map on-chain state enum to string
      const stateKey = Object.keys(onChainCampaign.state)[0];
      const stateMap: Record<string, string> = {
        draft: 'draft',
        collateralPending: 'collateral_pending',
        active: 'active',
        partialSuccess: 'partial_success',
        success: 'success',
        settlementPending: 'settlement_pending',
        settled: 'settled',
        failed: 'failed',
        cancelled: 'cancelled',
      };

      const onChainState = stateMap[stateKey] ?? 'unknown';

      if (onChainState !== 'active') {
        throw new HttpErrors.Conflict(
          `Campaign is "${onChainState}" on-chain. Investments are only allowed while active.`,
        );
      }
    } catch (error) {
      if (error instanceof HttpErrors.HttpError) {
        throw error;
      }
      // Log but don't fail the request if verification fails
      console.warn(`[MemePublic] On-chain verification failed for ${campaignId}:`, error);
    }
  }
}
