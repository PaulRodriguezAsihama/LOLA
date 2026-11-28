/**
 * Transaction helper for E2E tests.
 * Provides Anchor transaction submission, confirmation, and retry logic
 * that mirrors the backend's SolanaTxService.
 *
 * @see backend/src/services/solana-tx.service.ts
 */

import {
  Connection,
  TransactionSignature,
  TransactionConfirmationStrategy,
  BlockhashWithExpiryBlockHeight,
} from '@solana/web3.js';

export interface TxSubmitResult {
  signature: TransactionSignature;
  slot: number;
  blockhash: string;
  blockHeight: number;
}

export interface TxConfirmResult {
  signature: TransactionSignature;
  slot: number;
  status: 'confirmed' | 'failed';
  error?: string;
}

const MAX_ATTEMPTS = 5;
const RETRY_DELAY_MS = 2_000;

/**
 * Wait for a specified delay.
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Submit a transaction and wait for confirmation with retry logic.
 *
 * @param connection - Solana RPC connection
 * @param signedTransaction - The signed transaction (raw bytes)
 * @param maxAttempts - Maximum number of confirmation attempts
 * @returns Confirmed transaction result
 */
export async function submitAndConfirm(
  connection: Connection,
  signedTransaction: Uint8Array,
  maxAttempts: number = MAX_ATTEMPTS
): Promise<TxConfirmResult> {
  // Send the transaction
  const signature: TransactionSignature = await connection.sendRawTransaction(
    signedTransaction,
    {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
      maxRetries: 3,
    }
  );

  console.log(`[Tx] Submitted: ${signature}`);

  // Confirm with retries
  return confirmWithRetry(connection, signature, maxAttempts);
}

/**
 * Confirm a transaction by signature with retry logic.
 */
export async function confirmWithRetry(
  connection: Connection,
  signature: TransactionSignature,
  maxAttempts: number = MAX_ATTEMPTS
): Promise<TxConfirmResult> {
  let lastError: string | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const latestBlockhash = await connection.getLatestBlockhash('confirmed');
      const strategy: TransactionConfirmationStrategy = {
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      };

      const response = await connection.confirmTransaction(strategy, 'confirmed');

      if (response.value.err) {
        lastError = JSON.stringify(response.value.err);
        console.warn(`[Tx] Attempt ${attempt}/${maxAttempts} failed: ${lastError}`);

        if (attempt < maxAttempts) {
          await sleep(RETRY_DELAY_MS * attempt);
          continue;
        }
        return { signature, slot: response.context.slot, status: 'failed', error: lastError };
      }

      console.log(`[Tx] Confirmed at slot ${response.context.slot}`);
      return { signature, slot: response.context.slot, status: 'confirmed' };
    } catch (error: any) {
      lastError = error.message || String(error);
      console.warn(`[Tx] Attempt ${attempt}/${maxAttempts} error: ${lastError}`);

      if (attempt < maxAttempts) {
        await sleep(RETRY_DELAY_MS * attempt);
      }
    }
  }

  return { signature, slot: 0, status: 'failed', error: lastError };
}

/**
 * Get a transaction's status from a signature.
 */
export async function getTransactionStatus(
  connection: Connection,
  signature: TransactionSignature
): Promise<'confirmed' | 'failed' | 'not_found'> {
  const tx = await connection.getTransaction(signature, {
    commitment: 'confirmed',
  });

  if (!tx) return 'not_found';
  if (tx.meta?.err) return 'failed';
  return 'confirmed';
}

/**
 * Format a transaction signature for display/logging.
 */
export function formatSignature(signature: TransactionSignature): string {
  return `${signature.slice(0, 8)}...${signature.slice(-8)}`;
}
