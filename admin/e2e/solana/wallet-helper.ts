/**
 * Solana wallet helper for E2E tests.
 * Provides keypair management, signing, and balance checking.
 *
 * @note In E2E context, we use pre-funded keypairs to simulate
 *       different platform roles without needing UI wallet connection.
 */

import { Keypair, Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getTestWallets, TestWallet } from '../fixtures/test-wallets';

/**
 * Get the Solana RPC connection.
 * Uses environment variable or defaults to public devnet.
 */
export function getConnection(): Connection {
  const rpcUrl = process.env.SOLANA_DEVNET_RPC || 'https://api.devnet.solana.com';
  return new Connection(rpcUrl, {
    commitment: 'confirmed',
    wsEndpoint: process.env.SOLANA_DEVNET_WS || undefined,
  });
}

/**
 * Create a Keypair from a test wallet configuration.
 * Supports both base58 string and number array formats.
 */
export function createKeypair(wallet: TestWallet): Keypair {
  const { keypair } = wallet;

  if (typeof keypair === 'string') {
    // Base58-encoded secret key
    const bs58 = require('bs58').default;
    return Keypair.fromSecretKey(bs58.decode(keypair));
  }

  // Number array format (JSON)
  return Keypair.fromSecretKey(Uint8Array.from(keypair));
}

/**
 * Get the Keypair for a specific wallet role.
 */
export function getKeypairForRole(role: TestWallet['role']): Keypair {
  const wallets = getTestWallets();
  const wallet = Object.values(wallets).find(w => w.role === role);
  if (!wallet) throw new Error(`No wallet found for role: ${role}`);
  return createKeypair(wallet);
}

/**
 * Check SOL balance for a given public key.
 */
export async function getSolBalance(connection: Connection, publicKey: PublicKey): Promise<number> {
  const balance = await connection.getBalance(publicKey);
  return balance / LAMPORTS_PER_SOL;
}

/**
 * Check token (e.g. USDT) balance for a given wallet and mint.
 */
export async function getTokenBalance(
  connection: Connection,
  walletPubkey: PublicKey,
  mintAddress: string
): Promise<number> {
  const { getAssociatedTokenAddress } = require('@solana/spl-token');
  const mintPubkey = new PublicKey(mintAddress);
  const ata = await getAssociatedTokenAddress(mintPubkey, walletPubkey);

  try {
    const accountInfo = await connection.getTokenAccountBalance(ata);
    return Number(accountInfo.value.amount);
  } catch {
    return 0; // No ATA exists yet
  }
}

/**
 * Airdrop SOL to a wallet for testing.
 * Devnet airdrops are limited to 2 SOL per request.
 */
export async function airdropSol(
  connection: Connection,
  publicKey: PublicKey,
  amount: number = 2
): Promise<string> {
  const signature = await connection.requestAirdrop(
    publicKey,
    amount * LAMPORTS_PER_SOL
  );
  await connection.confirmTransaction(signature, 'confirmed');
  return signature;
}

/**
 * Ensure a wallet has sufficient SOL balance, airdropping if needed.
 */
export async function ensureSufficientSol(
  connection: Connection,
  keypair: Keypair,
  minBalance: number = 1
): Promise<void> {
  const balance = await getSolBalance(connection, keypair.publicKey);
  if (balance < minBalance) {
    const needed = Math.min(2, minBalance - balance); // Max 2 SOL per airdrop
    await airdropSol(connection, keypair.publicKey, needed);
    console.log(`[Wallet] Airdropped ${needed} SOL to ${keypair.publicKey.toBase58()}`);
  }
}

/**
 * Derive the Associated Token Account (ATA) address for a wallet and mint.
 */
export function deriveAta(walletPubkey: PublicKey, mintAddress: string): PublicKey {
  const { getAssociatedTokenAddressSync } = require('@solana/spl-token');
  const mintPubkey = new PublicKey(mintAddress);
  return getAssociatedTokenAddressSync(mintPubkey, walletPubkey);
}
