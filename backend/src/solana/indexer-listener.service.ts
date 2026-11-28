// @ts-nocheck
/**
 * SolanaIndexerListenerService
 *
 * Listens to `cattle_platform` program events and mirrors them into PostgreSQL
 * via the existing SolanaIndexerSyncService.syncBatch. The backend never
 * invents on-chain state; it only reflects what the program emits.
 *
 * Start it once per backend instance (e.g. from application.ts after boot).
 */
import {Connection, PublicKey, Commitment} from '@solana/web3.js';
import * as anchor from '@coral-xyz/anchor';
import {inject, BindingScope, injectable} from '@loopback/core';
import {CATTLE_PROGRAM_ID} from './constants';
import {SolanaIndexerSyncService} from '../services/solana-indexer-sync.service';

@injectable({scope: BindingScope.SINGLETON})
export class SolanaIndexerListenerService {
  private connection: Connection;
  private program: anchor.Program | null = null;
  private listeners: number[] = [];

  constructor(
    @inject('services.SolanaIndexerSyncService')
    private syncService: SolanaIndexerSyncService,
  ) {
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com',
      (process.env.SOLANA_COMMITMENT ?? 'confirmed') as Commitment,
    );
  }

  /** Wire the Anchor program (IDL must be loaded first). */
  attachProgram(program: anchor.Program): void {
    this.program = program;
  }

  async start(): Promise<void> {
    if (!this.program) {
      return;
    }
    const programId = new PublicKey(CATTLE_PROGRAM_ID);

    const campaignListener = this.connection.onProgramAccountChange(
      programId,
      async (accountInfo) => {
        try {
          const campaign = this.program!.coder.accounts.decode('campaign', accountInfo.accountInfo.data);
          await this.syncService.syncBatch({
            source: 'solana-indexer',
            campaigns: [
              {campaignId: campaign.campaignId, state: stateToBackend(campaign.state)},
            ],
          });
        } catch {
          try {
            const schedule = this.program!.coder.accounts.decode('campaignSchedule', accountInfo.accountInfo.data);
            await this.syncService.syncBatch({
              source: 'solana-indexer',
              campaigns: [
                {
                  campaignId: schedule.campaignId,
                  state: schedule.isPaid ? 'settlement_pending' : 'settlement_pending',
                  metadata: {scheduleIndex: schedule.index, isPaid: schedule.isPaid, paymentTimestamp: schedule.paymentTimestamp},
                },
              ],
            });
          } catch {
            try {
              const claim = this.program!.coder.accounts.decode('investorScheduleClaim', accountInfo.accountInfo.data);
              await this.syncService.syncBatch({
                source: 'solana-indexer',
                campaigns: [
                  {
                    campaignId: claim.campaignId,
                    state: 'settlement_pending',
                    metadata: {investor: claim.investor.toBase58(), scheduleIndex: claim.scheduleIndex, claimed: claim.claimed},
                  },
                ],
              });
            } catch {
              // Not a recognized account; ignore.
            }
          }
        }
      },
      (process.env.SOLANA_COMMITMENT ?? 'confirmed') as Commitment,
    );
    this.listeners.push(campaignListener);
  }

  async stop(): Promise<void> {
    for (const id of this.listeners) {
      await this.connection.removeProgramAccountChangeListener(id);
    }
    this.listeners = [];
  }
}

function stateToBackend(state: any): string {
  const map: Record<number, string> = {
    0: 'draft',
    1: 'collateral_pending',
    2: 'active',
    3: 'partial_success',
    4: 'success',
    5: 'settlement_pending',
    6: 'settled',
    7: 'failed',
    8: 'cancelled',
  };
  return map[state] ?? 'draft';
}
