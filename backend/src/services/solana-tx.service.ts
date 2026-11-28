import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {SolanaTx} from '../models';
import {TX_STATES, TX_TYPES, TX_ERROR_TYPES, TxType, TxState, TxErrorType} from '../models/solana-tx.model';
import {SolanaTxRepository} from '../repositories';
import {SolanaPdaService} from './solana-pda.service';

// Re-export state types for controller consumption
export {TX_STATES, TX_TYPES, TX_ERROR_TYPES, TxType, TxState, TxErrorType};

export type SubmitTxInput = {
  type: TxType;
  referenceType: string;
  referenceId: string;
  maxAttempts?: number;
  metadata?: object;
};

export type ConfirmTxInput = {
  signature: string;
  slot?: number;
  metadata?: object;
};

export type StateTransitionLogInput = {
  entityType: 'campaign' | 'project' | 'collateral' | 'investment';
  entityId: string;
  previousState: string;
  newState: string;
  triggeredBy: string;
  triggerRole?: string;
  metadata?: object;
};

export type MarkFailedInput = {
  errorMessage: string;
  errorType?: TxErrorType;
  metadata?: object;
};

export type RetryTxInput = {
  signature?: string;
  metadata?: object;
};

/**
 * SolanaTxService
 *
 * Manages the full lifecycle of Anchor transactions on Solana:
 * - Submit: records a new transaction intent with 'pending' status
 * - Confirm: marks a transaction as 'confirmed' with on-chain slot/signature
 * - Retry: resets attempts counter for retry (up to maxAttempts)
 * - Error Classification: categorises errors by type for observability
 *
 * All records are persisted in PostgreSQL for traceability and audit.
 */
@injectable({scope: BindingScope.TRANSIENT})
export class SolanaTxService {
  constructor(
    @repository(SolanaTxRepository)
    private solanaTxRepository: SolanaTxRepository,
    @inject('services.SolanaPdaService')
    private solanaPdaService: SolanaPdaService,
  ) {}

  /**
   * Submit a new transaction intent.
   * Derives a deterministic txId, validates inputs, and persists with 'pending' status.
   */
  async submit(input: SubmitTxInput): Promise<SolanaTx> {
    this.validateType(input.type);
    this.validateReferenceType(input.referenceType);
    this.validateReferenceId(input.referenceId);

    const maxAttempts = input.maxAttempts ?? 3;
    if (maxAttempts < 1 || maxAttempts > 10) {
      throw new Error(
        `maxAttempts must be between 1 and 10 (received: ${maxAttempts})`,
      );
    }

    // Derive deterministic transaction ID
    const txId = this.solanaPdaService.deriveDeterministicId(
      'solana-tx',
      [input.type, input.referenceType, input.referenceId],
    );

    // Check for duplicate submission
    const existing = await this.solanaTxRepository.findOne({
      where: {txId},
    });

    if (existing) {
      throw new Error(
        `Transaction "${txId}" already exists with status "${existing.status}". ` +
        `Use retry() for retries or query by txId to check status.`,
      );
    }

    return this.solanaTxRepository.create({
      txId,
      type: input.type,
      referenceType: input.referenceType.trim(),
      referenceId: input.referenceId.trim(),
      status: 'pending',
      attempts: 0,
      maxAttempts,
      metadata: input.metadata ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * Confirm a pending transaction after on-chain acceptance.
   * Stores the signature and optional slot number.
   */
  async confirm(txId: string, input: ConfirmTxInput): Promise<SolanaTx> {
    if (!txId?.trim()) {
      throw new Error('txId is required');
    }
    if (!input.signature?.trim()) {
      throw new Error('signature is required to confirm a transaction');
    }

    const tx = await this.solanaTxRepository.findOne({
      where: {txId},
    });

    if (!tx) {
      throw new Error(`Transaction "${txId}" not found`);
    }

    if (tx.status !== 'pending') {
      throw new Error(
        `Cannot confirm transaction "${txId}" with status "${tx.status}". ` +
        `Only 'pending' transactions can be confirmed.`,
      );
    }

    // Check for duplicate signature across all records
    const existingBySignature = await this.solanaTxRepository.findOne({
      where: {signature: input.signature.trim()},
    });

    if (existingBySignature && existingBySignature.txId !== txId) {
      throw new Error(
        `Signature "${input.signature}" is already associated with transaction "${existingBySignature.txId}". ` +
        `Each signature must be unique per transaction.`,
      );
    }

    await this.solanaTxRepository.updateById(tx.id, {
      status: 'confirmed',
      signature: input.signature.trim(),
      slot: input.slot ?? undefined,
      attempts: tx.attempts + 1,
      metadata: {...(tx.metadata as object ?? {}), ...(input.metadata ?? {})},
      updatedAt: new Date(),
    });

    const updated = await this.solanaTxRepository.findById(tx.id);
    return updated;
  }

  /**
   * Mark a transaction as failed with a classified error type.
   * If attempts remain, the caller can retry via retry().
   */
  async markFailed(txId: string, input: MarkFailedInput): Promise<SolanaTx> {
    if (!txId?.trim()) {
      throw new Error('txId is required');
    }
    if (!input.errorMessage?.trim()) {
      throw new Error('errorMessage is required when marking a transaction as failed');
    }

    const tx = await this.solanaTxRepository.findOne({
      where: {txId},
    });

    if (!tx) {
      throw new Error(`Transaction "${txId}" not found`);
    }

    if (tx.status === 'confirmed') {
      throw new Error(
        `Cannot mark transaction "${txId}" as failed. It is already 'confirmed'.`,
      );
    }

    // Classify error if no explicit type was provided
    const classifiedType = input.errorType ?? this.classifyError(input.errorMessage);

    await this.solanaTxRepository.updateById(tx.id, {
      status: 'failed',
      errorType: classifiedType,
      errorMessage: input.errorMessage.trim(),
      attempts: tx.attempts + 1,
      metadata: {...(tx.metadata as object ?? {}), ...(input.metadata ?? {})},
      updatedAt: new Date(),
    });

    const updated = await this.solanaTxRepository.findById(tx.id);
    return updated;
  }

  /**
   * Retry a failed, dropped, or expired transaction.
   * Resets status to 'pending' if attempts remain.
   */
  async retry(txId: string, input: RetryTxInput = {}): Promise<SolanaTx> {
    if (!txId?.trim()) {
      throw new Error('txId is required');
    }

    const tx = await this.solanaTxRepository.findOne({
      where: {txId},
    });

    if (!tx) {
      throw new Error(`Transaction "${txId}" not found`);
    }

    const retryableStatuses: TxState[] = ['failed', 'dropped', 'expired'];

    if (!retryableStatuses.includes(tx.status as TxState)) {
      throw new Error(
        `Cannot retry transaction "${txId}" with status "${tx.status}". ` +
        `Only 'failed', 'dropped', or 'expired' transactions can be retried.`,
      );
    }

    if (tx.attempts >= tx.maxAttempts) {
      throw new Error(
        `Transaction "${txId}" has exhausted all ${tx.maxAttempts} retry attempts. ` +
        `Maximum attempts reached, cannot retry further.`,
      );
    }

    await this.solanaTxRepository.updateById(tx.id, {
      status: 'pending',
      errorType: undefined,
      errorMessage: undefined,
      signature: input.signature?.trim() ?? tx.signature,
      metadata: {...(tx.metadata as object ?? {}), ...(input.metadata ?? {})},
      updatedAt: new Date(),
    });

    const updated = await this.solanaTxRepository.findById(tx.id);
    return updated;
  }

  /**
   * Get a transaction by its deterministic txId.
   */
  async getByTxId(txId: string): Promise<SolanaTx | null> {
    if (!txId?.trim()) {
      throw new Error('txId is required');
    }

    return this.solanaTxRepository.findOne({
      where: {txId},
    });
  }

  /**
   * Get a transaction by its on-chain signature.
   */
  async getBySignature(signature: string): Promise<SolanaTx | null> {
    if (!signature?.trim()) {
      throw new Error('signature is required');
    }

    return this.solanaTxRepository.findOne({
      where: {signature: signature.trim()},
    });
  }

  /**
   * Get all transactions for a given reference (business entity).
   */
  async getByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<SolanaTx[]> {
    if (!referenceType?.trim()) {
      throw new Error('referenceType is required');
    }
    if (!referenceId?.trim()) {
      throw new Error('referenceId is required');
    }

    return this.solanaTxRepository.find({
      where: {referenceType: referenceType.trim(), referenceId: referenceId.trim()},
      order: ['createdAt DESC'],
    });
  }

  /**
   * Get all transactions currently in 'pending' status.
   * Useful for background workers that monitor unconfirmed txs.
   */
  async getPendingTransactions(): Promise<SolanaTx[]> {
    return this.solanaTxRepository.find({
      where: {status: 'pending'},
      order: ['createdAt ASC'],
    });
  }

  /**
   * Get all transactions that have failed and can still be retried.
   * Uses maxAttempts <= 3 as the default threshold, matching the service default.
   */
  async getRetryableTransactions(): Promise<SolanaTx[]> {
    const transactions = await this.solanaTxRepository.find({
      where: {
        status: {inq: ['failed', 'dropped', 'expired']},
      },
      order: ['updatedAt ASC'],
    });

    // Respect each transaction's configured retry ceiling.
    return transactions.filter(tx => tx.attempts < (tx.maxAttempts ?? 3));
  }

  /**
   * List all transactions (most recent first).
   */
  async findAll(): Promise<SolanaTx[]> {
    return this.solanaTxRepository.find({
      order: ['createdAt DESC'],
    });
  }

  /**
   * Log a business-level state transition for audit trail purposes.
   * Creates a transaction record with type 'update_state' that captures:
   * - Which entity type and ID changed (campaign, project, collateral, investment)
   * - The previous and new state values
   * - Who triggered the transition (wallet or user ID)
   * - What role they held
   *
   * This enables full traceability of all state changes across the platform.
   */
  async logStateTransition(
    input: StateTransitionLogInput,
  ): Promise<SolanaTx | void> {
    if (!input.entityType?.trim()) {
      throw new Error('entityType is required for state transition audit');
    }
    if (!input.entityId?.trim()) {
      throw new Error('entityId is required for state transition audit');
    }
    if (input.previousState == null) {
      throw new Error('previousState is required for state transition audit');
    }
    if (input.newState == null) {
      throw new Error('newState is required for state transition audit');
    }
    if (!input.triggeredBy?.trim()) {
      throw new Error('triggeredBy is required for state transition audit');
    }

    if (input.previousState === input.newState) {
      // Silently skip audit log when state hasn't changed (e.g., calculateReturns
      // updates returnAmount without changing investment status).
      return;
    }

    // Derive a deterministic audit ID for deduplication
    const auditId = this.solanaPdaService.deriveDeterministicId(
      'state-transition',
      [
        input.entityType,
        input.entityId,
        input.previousState,
        input.newState,
        input.triggeredBy,
        String(Date.now()),
      ],
    );

    return this.solanaTxRepository.create({
      txId: auditId,
      type: 'update_state',
      referenceType: input.entityType,
      referenceId: input.entityId,
      status: 'confirmed',
      attempts: 1,
      maxAttempts: 1,
      metadata: {
        previousState: input.previousState,
        newState: input.newState,
        triggeredBy: input.triggeredBy,
        triggerRole: input.triggerRole ?? 'unknown',
        ...(input.metadata ?? {}),
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * Classify a Solana/Anchor error message into a standardised error type.
   * Uses pattern matching on common Solana error messages.
   */
  classifyError(errorMessage: string): TxErrorType {
    if (!errorMessage) {
      return 'unknown';
    }

    const normalized = errorMessage.toLowerCase();

    // Insufficient funds for transaction fee
    if (
      normalized.includes('insufficient funds') ||
      normalized.includes('insufficient lamports') ||
      normalized.includes('0x1') ||
      normalized.includes('attempt to debit') ||
      normalized.includes('insufficient funds for fee')
    ) {
      return 'insufficient_funds';
    }

    // Slot skipped (block was skipped by the validator)
    if (
      normalized.includes('slot skipped') ||
      normalized.includes('block was skipped') ||
      normalized.includes('blockhash not found')
    ) {
      return 'slot_skipped';
    }

    // Blockhash expired (transaction took too long)
    if (
      normalized.includes('blockhash') ||
      normalized.includes('expired') ||
      normalized.includes('block height exceeded') ||
      normalized.includes('too many transactions')
    ) {
      return 'blockhash_expired';
    }

    // Simulation error (Anchor instruction simulation failed)
    if (
      normalized.includes('simulation') ||
      normalized.includes('simulate') ||
      normalized.includes('instruction simulation') ||
      normalized.includes('would result in')
    ) {
      return 'simulation_error';
    }

    // Account not found (missing account in the transaction)
    if (
      normalized.includes('account not found') ||
      normalized.includes('account does not exist') ||
      normalized.includes('unknown account') ||
      normalized.includes('failed to find account')
    ) {
      return 'account_not_found';
    }

    // Invalid instruction (Anchor program error)
    if (
      normalized.includes('invalid instruction') ||
      normalized.includes('instruction error') ||
      normalized.includes('custom program error') ||
      normalized.includes('anchor') ||
      normalized.includes('0x1770') ||
      normalized.includes('0x7d')
    ) {
      return 'invalid_instruction';
    }

    // Account in use (transaction would lock an already-locked account)
    if (
      normalized.includes('account in use') ||
      normalized.includes('already in use') ||
      normalized.includes('account busy')
    ) {
      return 'account_in_use';
    }

    // Timeout (transaction confirmation timed out)
    if (
      normalized.includes('timeout') ||
      normalized.includes('timed out') ||
      normalized.includes('time out') ||
      normalized.includes('could not confirm')
    ) {
      return 'timeout';
    }

    return 'unknown';
  }

  /**
   * Get the current status and retry summary for a transaction.
   */
  async getStatusSummary(txId: string): Promise<{
    txId: string;
    status: string;
    attempts: number;
    maxAttempts: number;
    canRetry: boolean;
    errorType?: string;
    errorMessage?: string;
  }> {
    const tx = await this.getByTxId(txId);

    if (!tx) {
      throw new Error(`Transaction "${txId}" not found`);
    }

    const retryableStatuses: TxState[] = ['failed', 'dropped', 'expired'];
    const canRetry =
      retryableStatuses.includes(tx.status as TxState) &&
      tx.attempts < tx.maxAttempts;

    return {
      txId: tx.txId,
      status: tx.status,
      attempts: tx.attempts,
      maxAttempts: tx.maxAttempts,
      canRetry,
      errorType: tx.errorType,
      errorMessage: tx.errorMessage,
    };
  }

  private validateType(type: string): asserts type is TxType {
    if (!type?.trim()) {
      throw new Error('Transaction type is required');
    }
    if (!(TX_TYPES as readonly string[]).includes(type)) {
      throw new Error(
        `Invalid transaction type "${type}". Valid types: ${TX_TYPES.join(', ')}`,
      );
    }
  }

  private validateReferenceType(referenceType: string): asserts referenceType is string {
    if (!referenceType?.trim()) {
      throw new Error('referenceType is required');
    }
  }

  private validateReferenceId(referenceId: string): asserts referenceId is string {
    if (!referenceId?.trim()) {
      throw new Error('referenceId is required');
    }
  }
}
