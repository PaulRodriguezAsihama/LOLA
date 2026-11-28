import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {
  COLLATERAL_STATES,
  INVESTMENT_STATES,
  SOLANA_CAMPAIGN_STATES,
  TX_ERROR_TYPES,
  TX_STATES,
  TxErrorType,
  TxState,
} from '../models';
import {
  SolanaCampaignRepository,
  SolanaCollateralRepository,
  SolanaInvestmentRepository,
  SolanaTxRepository,
} from '../repositories';

export type IndexerTxSyncItem = {
  txId: string;
  status: TxState;
  signature?: string;
  slot?: number;
  errorType?: TxErrorType;
  errorMessage?: string;
  metadata?: object;
};

export type IndexerCampaignSyncItem = {
  campaignId: string;
  state: string;
  metadata?: object;
};

export type IndexerInvestmentSyncItem = {
  investmentId: string;
  status: string;
  txSignature?: string;
  returns?: number;
  metadata?: object;
};

export type IndexerCollateralSyncItem = {
  depositId: string;
  status: string;
  txSignature?: string;
  metadata?: object;
};

export type IndexerSyncBatchInput = {
  source: string;
  slot?: number;
  blockTime?: Date | string;
  transactions?: IndexerTxSyncItem[];
  campaigns?: IndexerCampaignSyncItem[];
  investments?: IndexerInvestmentSyncItem[];
  collaterals?: IndexerCollateralSyncItem[];
};

export type IndexerSyncBatchResult = {
  source: string;
  slot?: number;
  blockTime?: string;
  processedAt: string;
  totals: {
    transactions: number;
    campaigns: number;
    investments: number;
    collaterals: number;
  };
  updated: {
    transactions: number;
    campaigns: number;
    investments: number;
    collaterals: number;
  };
  created: {
    transactions: number;
  };
  skipped: {
    campaignsNotFound: string[];
    investmentsNotFound: string[];
    collateralsNotFound: string[];
  };
};

export type IndexerDashboardSummary = {
  campaigns: {
    total: number;
    byState: Record<string, number>;
  };
  investments: {
    total: number;
    byStatus: Record<string, number>;
  };
  collaterals: {
    total: number;
    byStatus: Record<string, number>;
  };
  transactions: {
    total: number;
    byStatus: Record<string, number>;
  };
  latestUpdates: {
    campaignUpdatedAt?: string;
    investmentUpdatedAt?: string;
    collateralUpdatedAt?: string;
    transactionUpdatedAt?: string;
  };
};

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaIndexerSyncService {
  constructor(
    @repository(SolanaTxRepository)
    private solanaTxRepository: SolanaTxRepository,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @repository(SolanaInvestmentRepository)
    private solanaInvestmentRepository: SolanaInvestmentRepository,
    @repository(SolanaCollateralRepository)
    private solanaCollateralRepository: SolanaCollateralRepository,
  ) {}

  async syncBatch(input: IndexerSyncBatchInput): Promise<IndexerSyncBatchResult> {
    this.validateBatchInput(input);

    const processedAt = new Date();
    const blockTime = input.blockTime ? new Date(input.blockTime).toISOString() : undefined;

    const result: IndexerSyncBatchResult = {
      source: input.source.trim(),
      slot: input.slot,
      blockTime,
      processedAt: processedAt.toISOString(),
      totals: {
        transactions: input.transactions?.length ?? 0,
        campaigns: input.campaigns?.length ?? 0,
        investments: input.investments?.length ?? 0,
        collaterals: input.collaterals?.length ?? 0,
      },
      updated: {
        transactions: 0,
        campaigns: 0,
        investments: 0,
        collaterals: 0,
      },
      created: {
        transactions: 0,
      },
      skipped: {
        campaignsNotFound: [],
        investmentsNotFound: [],
        collateralsNotFound: [],
      },
    };

    for (const txItem of input.transactions ?? []) {
      this.validateTxSyncItem(txItem);

      const existing = await this.solanaTxRepository.findOne({
        where: {txId: txItem.txId.trim()},
      });

      const metadata = {
        ...(existing?.metadata as object ?? {}),
        ...(txItem.metadata ?? {}),
        indexerSource: input.source.trim(),
        indexerSlot: input.slot,
        indexedBlockTime: blockTime,
      };

      if (existing) {
        await this.solanaTxRepository.updateById(existing.id, {
          status: txItem.status,
          signature: txItem.signature?.trim() ?? existing.signature,
          slot: txItem.slot ?? input.slot ?? existing.slot,
          errorType: txItem.errorType,
          errorMessage: txItem.errorMessage?.trim(),
          metadata,
          updatedAt: processedAt,
        });
        result.updated.transactions++;
      } else {
        await this.solanaTxRepository.create({
          txId: txItem.txId.trim(),
          type: 'custom',
          referenceType: 'indexer',
          referenceId: txItem.txId.trim(),
          status: txItem.status,
          signature: txItem.signature?.trim(),
          slot: txItem.slot ?? input.slot,
          errorType: txItem.errorType,
          errorMessage: txItem.errorMessage?.trim(),
          attempts: 0,
          maxAttempts: 3,
          metadata,
          createdAt: processedAt,
          updatedAt: processedAt,
        });
        result.created.transactions++;
      }
    }

    for (const campaignItem of input.campaigns ?? []) {
      this.validateCampaignSyncItem(campaignItem);

      const campaign = await this.solanaCampaignRepository.findOne({
        where: {campaignId: campaignItem.campaignId.trim()},
      });

      if (!campaign) {
        result.skipped.campaignsNotFound.push(campaignItem.campaignId.trim());
        continue;
      }

      await this.solanaCampaignRepository.updateById(campaign.id, {
        state: campaignItem.state,
        metadata: {
          ...(campaign.metadata as object ?? {}),
          ...(campaignItem.metadata ?? {}),
          indexerSource: input.source.trim(),
          indexerSlot: input.slot,
          indexedBlockTime: blockTime,
        },
        updatedAt: processedAt,
      });
      result.updated.campaigns++;
    }

    for (const investmentItem of input.investments ?? []) {
      this.validateInvestmentSyncItem(investmentItem);

      const investment = await this.solanaInvestmentRepository.findOne({
        where: {investmentId: investmentItem.investmentId.trim()},
      });

      if (!investment) {
        result.skipped.investmentsNotFound.push(investmentItem.investmentId.trim());
        continue;
      }

      await this.solanaInvestmentRepository.updateById(investment.id, {
        status: investmentItem.status,
        txSignature: investmentItem.txSignature?.trim() ?? investment.txSignature,
        returns: investmentItem.returns ?? investment.returns,
        metadata: {
          ...(investment.metadata as object ?? {}),
          ...(investmentItem.metadata ?? {}),
          indexerSource: input.source.trim(),
          indexerSlot: input.slot,
          indexedBlockTime: blockTime,
        },
        updatedAt: processedAt,
      });
      result.updated.investments++;
    }

    for (const collateralItem of input.collaterals ?? []) {
      this.validateCollateralSyncItem(collateralItem);

      const collateral = await this.solanaCollateralRepository.findOne({
        where: {depositId: collateralItem.depositId.trim()},
      });

      if (!collateral) {
        result.skipped.collateralsNotFound.push(collateralItem.depositId.trim());
        continue;
      }

      await this.solanaCollateralRepository.updateById(collateral.id, {
        status: collateralItem.status,
        txSignature: collateralItem.txSignature?.trim() ?? collateral.txSignature,
        metadata: {
          ...(collateral.metadata as object ?? {}),
          ...(collateralItem.metadata ?? {}),
          indexerSource: input.source.trim(),
          indexerSlot: input.slot,
          indexedBlockTime: blockTime,
        },
        updatedAt: processedAt,
      });
      result.updated.collaterals++;
    }

    return result;
  }

  async getDashboardSummary(): Promise<IndexerDashboardSummary> {
    const [
      campaigns,
      investments,
      collaterals,
      transactions,
    ] = await Promise.all([
      this.solanaCampaignRepository.find(),
      this.solanaInvestmentRepository.find(),
      this.solanaCollateralRepository.find(),
      this.solanaTxRepository.find(),
    ]);

    return {
      campaigns: {
        total: campaigns.length,
        byState: this.countByField(campaigns, 'state'),
      },
      investments: {
        total: investments.length,
        byStatus: this.countByField(investments, 'status'),
      },
      collaterals: {
        total: collaterals.length,
        byStatus: this.countByField(collaterals, 'status'),
      },
      transactions: {
        total: transactions.length,
        byStatus: this.countByField(transactions, 'status'),
      },
      latestUpdates: {
        campaignUpdatedAt: this.getLatestUpdatedAt(campaigns),
        investmentUpdatedAt: this.getLatestUpdatedAt(investments),
        collateralUpdatedAt: this.getLatestUpdatedAt(collaterals),
        transactionUpdatedAt: this.getLatestUpdatedAt(transactions),
      },
    };
  }

  private validateBatchInput(input: IndexerSyncBatchInput): void {
    if (!input.source?.trim()) {
      throw new Error('source is required');
    }

    const hasItems =
      (input.transactions?.length ?? 0) > 0 ||
      (input.campaigns?.length ?? 0) > 0 ||
      (input.investments?.length ?? 0) > 0 ||
      (input.collaterals?.length ?? 0) > 0;

    if (!hasItems) {
      throw new Error(
        'At least one sync item is required in transactions, campaigns, investments, or collaterals',
      );
    }

    if (input.slot != null && (!Number.isInteger(input.slot) || input.slot < 0)) {
      throw new Error('slot must be a non-negative integer');
    }

    if (input.blockTime && isNaN(new Date(input.blockTime).getTime())) {
      throw new Error('blockTime must be a valid date');
    }
  }

  private validateTxSyncItem(item: IndexerTxSyncItem): void {
    if (!item.txId?.trim()) {
      throw new Error('txId is required for transaction sync');
    }

    if (!TX_STATES.includes(item.status)) {
      throw new Error(`Invalid transaction status: ${item.status}`);
    }

    if (item.errorType && !TX_ERROR_TYPES.includes(item.errorType)) {
      throw new Error(`Invalid transaction errorType: ${item.errorType}`);
    }

    if (item.slot != null && (!Number.isInteger(item.slot) || item.slot < 0)) {
      throw new Error('transaction slot must be a non-negative integer');
    }
  }

  private validateCampaignSyncItem(item: IndexerCampaignSyncItem): void {
    if (!item.campaignId?.trim()) {
      throw new Error('campaignId is required for campaign sync');
    }

    if (!SOLANA_CAMPAIGN_STATES.includes(item.state as typeof SOLANA_CAMPAIGN_STATES[number])) {
      throw new Error(`Invalid campaign state: ${item.state}`);
    }
  }

  private validateInvestmentSyncItem(item: IndexerInvestmentSyncItem): void {
    if (!item.investmentId?.trim()) {
      throw new Error('investmentId is required for investment sync');
    }

    if (!INVESTMENT_STATES.includes(item.status as typeof INVESTMENT_STATES[number])) {
      throw new Error(`Invalid investment status: ${item.status}`);
    }

    if (item.returns != null && (!Number.isInteger(item.returns) || item.returns < 0)) {
      throw new Error('returns must be a non-negative integer');
    }
  }

  private validateCollateralSyncItem(item: IndexerCollateralSyncItem): void {
    if (!item.depositId?.trim()) {
      throw new Error('depositId is required for collateral sync');
    }

    if (!COLLATERAL_STATES.includes(item.status as typeof COLLATERAL_STATES[number])) {
      throw new Error(`Invalid collateral status: ${item.status}`);
    }
  }

  private countByField(rows: unknown[], field: string): Record<string, number> {
    const counts: Record<string, number> = {};

    for (const row of rows) {
      const data = row as Record<string, unknown>;
      const value = String(data[field] ?? 'unknown');
      counts[value] = (counts[value] ?? 0) + 1;
    }

    return counts;
  }

  private getLatestUpdatedAt(rows: unknown[]): string | undefined {
    if (!rows.length) {
      return undefined;
    }

    let maxTime = 0;
    for (const row of rows) {
      const data = row as {updatedAt?: Date | string};

      if (!data.updatedAt) {
        continue;
      }

      const timestamp = new Date(data.updatedAt).getTime();
      if (!isNaN(timestamp) && timestamp > maxTime) {
        maxTime = timestamp;
      }
    }

    return maxTime > 0 ? new Date(maxTime).toISOString() : undefined;
  }
}
