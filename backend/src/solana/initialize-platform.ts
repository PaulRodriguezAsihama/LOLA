/**
 * initialize-platform.ts
 *
 * Standalone init script. Idempotent — safe to re-run.
 *
 * Reads env vars directly (no dotenv), loads the IDL and creates the
 * SolanaAnchorClientService, then calls initializePlatformRegistry
 * on devnet.
 *
 * Usage:
 *   set SOLANA_RPC_URL=https://api.devnet.solana.com
 *   set SOLANA_AUTHORITY_SECRET_KEY=<base58>
 *   set SOLANA_PROGRAM_ID=EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd
 *   npx ts-node src/solana/initialize-platform.ts
 *
 * Or with lb-tsc (pre-build + run):
 *   npm run build && node dist/solana/initialize-platform.js
 */
import {Connection, PublicKey, LAMPORTS_PER_SOL} from '@solana/web3.js';
import {derivePlatformPda} from './pda';
import {SolanaAnchorClientService} from './anchor-client.service';
import idl from './cattle_platform.idl.json';

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

async function main() {
  // ── Config ──────────────────────────────────────────────────────────
  const rpcUrl = requireEnv('SOLANA_RPC_URL');
  const secretKey = requireEnv('SOLANA_AUTHORITY_SECRET_KEY');
  const programId = requireEnv('SOLANA_PROGRAM_ID');

  console.log('── Solana Platform Initializer ──');
  console.log('RPC:', rpcUrl);
  console.log('Program ID:', programId);
  console.log('Authority pubkey will be derived after connecting...');

  // ── Instantiate client ──────────────────────────────────────────────
  const client = await SolanaAnchorClientService.load(
    {
      rpcUrl,
      authoritySecretKeyBase58: secretKey,
      commitment: 'confirmed',
    },
    idl,
  );

  console.log('Authority:', client.getAuthority()?.toBase58());

  // ── Check devnet connection ─────────────────────────────────────────
  const version = await client.connection.getVersion();
  console.log('Solana node version:', version);

  const authBal = await client.connection.getBalance(
    new PublicKey(client.getAuthority()!),
  );
  console.log(`Authority balance: ${authBal / LAMPORTS_PER_SOL} SOL`);

  // ── Initialize Platform Registry ────────────────────────────────────
  // These are the authorities and defaults for the platform.
  // The authority wallet itself is the initial governance/ops/treasury.
  const authority = client.getAuthority()!.toBase58();
  const defaultCollateralMint = 'Es9vMFrzaCer3KQ2EdD4w5iNg2FvKzU5E4P6FqTzMyPk'; // USDT devnet

  // Check if platform already initialized to make the script idempotent
  const platformPda = new PublicKey(derivePlatformPda());
  const existingInfo = await client.connection.getAccountInfo(platformPda);
  if (existingInfo) {
    console.log('ℹ️ Platform registry already initialized!');
    console.log(`   Platform PDA: ${platformPda.toBase58()}`);
    return;
  }

  console.log('\n── Calling initializePlatformRegistry ──');
  console.log('Authority:', authority);
  console.log('Default collateral mint:', defaultCollateralMint);

  const sig = await client.initializePlatform(
    'cattle-platform-v1',            // platformId
    authority,                        // governanceAuthority
    authority,                        // operationsAuthority
    authority,                        // treasuryAuthority
    defaultCollateralMint,            // defaultCollateralMint (USDT devnet)
    5000,                             // defaultSoftCapBps (50%)
    10000,                            // defaultHardCapBps (100%)
    0,                                // defaultInvestmentMode (0 = public)
  );

  console.log('\n✅ Platform initialized!');
  console.log('Transaction signature:', sig);
  console.log(`Explorer: https://explorer.solana.com/tx/${sig}?cluster=devnet`);
}

main().catch(err => {
  console.error('\n❌ Initialization failed:', err);
  process.exit(1);
});
