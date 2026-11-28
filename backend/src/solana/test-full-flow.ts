/**
 * test-full-flow.ts
 *
 * Comprehensive integration test for the full on-chain flow:
 *   US-2.1  Create Project (with SPL Token mint)
 *   US-2.2  Create Campaign (linked to project)
 *   US-2.3  Deposit Collateral (using a test SPL token)
 *   US-2.4  Activate + Invest (optional, requires devnet USDT)
 *
 * Creates a test SPL token (authority-controlled) to use as collateral,
 * so deposit_collateral can transfer real tokens.
 *
 * Usage:
 *   $env:SOLANA_RPC_URL="https://api.devnet.solana.com"
 *   $env:SOLANA_AUTHORITY_SECRET_KEY="<base58>"
 *   $env:SOLANA_PROGRAM_ID="EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd"
 *   npm run build && node dist/solana/test-full-flow.js
 */
import * as anchor from '@coral-xyz/anchor';
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  Account as TokenAccount,
} from '@solana/spl-token';
import {PublicKey, Keypair} from '@solana/web3.js';
import bs58 from 'bs58';
import {SolanaAnchorClientService} from './anchor-client.service';
import idl from './cattle_platform.idl.json';
import {
  deriveProjectPda,
  deriveMintPda,
  deriveMetadataPda,
  derivePlatformPda,
  deriveTemplatePda,
  deriveCampaignPda,
  deriveVaultPda,
  deriveStatsPda,
} from './pda';

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

async function main() {
  const rpcUrl = requireEnv('SOLANA_RPC_URL');
  const secretKeyBase58 = requireEnv('SOLANA_AUTHORITY_SECRET_KEY');
  const programId = requireEnv('SOLANA_PROGRAM_ID');

  console.log('═══ Full On-Chain Flow Test ═══');
  console.log('RPC:', rpcUrl);
  console.log('Program ID:', programId);

  // ── Setup: load client & authority ──
  const client = await SolanaAnchorClientService.load(
    {rpcUrl, authoritySecretKeyBase58: secretKeyBase58, commitment: 'confirmed'},
    idl,
  );

  const authorityKeypair = Keypair.fromSecretKey(bs58.decode(secretKeyBase58));
  const authority = authorityKeypair.publicKey.toBase58();
  const connection = client.connection;

  console.log('Authority:', authority);

  const ts = Date.now();
  const platformId = 'cattle-platform-v1';

  // ═══════════════════════════════════════════════════════════════
  // Step 0: Create a test SPL token for collateral
  // ═══════════════════════════════════════════════════════════════
  console.log('\n── Step 0: Create Test Collateral Token ──');

  // Create a mint where the authority is our wallet (so we can mint tokens)
  const testMint = await createMint(
    connection,
    authorityKeypair,          // payer
    authorityKeypair.publicKey, // mint authority
    authorityKeypair.publicKey, // freeze authority
    6,                          // decimals (USDC-like)
  );
  console.log('Test Mint:', testMint.toBase58());

  // Create an ATA for the authority
  const authorityAta = await getOrCreateAssociatedTokenAccount(
    connection,
    authorityKeypair,
    testMint,
    authorityKeypair.publicKey,
  );
  console.log('Authority ATA:', authorityAta.address.toBase58());

  const mintAmount = 100_000 * 10 ** 6; // 100,000 tokens (6 decimals)
  await mintTo(
    connection,
    authorityKeypair,
    testMint,
    authorityAta.address,
    authorityKeypair.publicKey, // mint authority
    mintAmount,
  );
  console.log(`Minted ${mintAmount} tokens to authority ATA`);

  // ═══════════════════════════════════════════════════════════════
  // Step 1: Create Project (US-2.1)
  // ═══════════════════════════════════════════════════════════════
  const projectId = `flow-test-${ts}`;
  console.log('\n── Step 1: Create Project ──');
  console.log('Project ID:', projectId);

  const projectMint = deriveMintPda(projectId);

  const createProjSig = await client.createProject(
    projectId,
    'Full Flow Test',
    'FFT',
    new anchor.BN(10_000_000),
    9,
    authority,
    platformId,
    'https://example.com/flow-test.json',
    new anchor.BN(100),
    testMint.toBase58(),  // use test mint as collateral mint
  );
  console.log('✅ Project created!');
  console.log('Tx:', `https://explorer.solana.com/tx/${createProjSig}?cluster=devnet`);
  console.log('Project PDA:', deriveProjectPda(projectId));

  // ═══════════════════════════════════════════════════════════════
  // Step 2: Create Campaign (US-2.2)
  // ═══════════════════════════════════════════════════════════════
  const campaignId = `flow-campaign-${ts}`;
  const templateId = 1; // "Public Equity Round"

  const now = Math.floor(Date.now() / 1000);
  const startDate = now - 3600;       // started 1 hour ago
  const endDate = now + 30 * 86400;   // ends 30 days from now

  console.log('\n── Step 2: Create Campaign ──');
  console.log('Campaign ID:', campaignId);

  const createCampaignSig = await client.createCampaign(
    campaignId,
    projectId,
    templateId,
    'Public Equity Round 1',
    new anchor.BN(50_000),           // funding goal
    new anchor.BN(10_000),           // min funding goal
    new anchor.BN(startDate),
    new anchor.BN(endDate),
    authority,
    platformId,
    new anchor.BN(25_000),           // collateral amount (25_000 test tokens)
    new anchor.BN(2),                // token price
    testMint.toBase58(),             // collateral mint = our test token
  );
  console.log('✅ Campaign created!');
  console.log('Tx:', `https://explorer.solana.com/tx/${createCampaignSig}?cluster=devnet`);
  console.log('Campaign PDA:', deriveCampaignPda(campaignId));
  console.log('Vault PDA:', deriveVaultPda(campaignId));

  // ═══════════════════════════════════════════════════════════════
  // Step 3: Deposit Collateral (US-2.3)
  // ═══════════════════════════════════════════════════════════════
  // The vault PDA is the TokenAccount that receives collateral.
  // We need to transfer test tokens from authority's ATA to the vault.
  console.log('\n── Step 3: Deposit Collateral ──');

  const depositAmount = 25_000 * 10 ** 6; // 25,000 test tokens (with 6 decimals)
  const depositSig = await client.depositCollateral(
    campaignId,
    new anchor.BN(depositAmount),
    authorityAta.address.toBase58(),
  );
  console.log('✅ Collateral deposited!');
  console.log('Tx:', `https://explorer.solana.com/tx/${depositSig}?cluster=devnet`);

  // ═══════════════════════════════════════════════════════════════
  // Step 4: Activate Campaign
  // ═══════════════════════════════════════════════════════════════
  // Note: activate_campaign requires the caller to be the operations_authority.
  // Our authority wallet IS the operations_authority (set during initialize_platform).
  console.log('\n── Step 4: Activate Campaign ──');

  const activateSig = await client.activateCampaign(campaignId);
  console.log('✅ Campaign activated!');
  console.log('Tx:', `https://explorer.solana.com/tx/${activateSig}?cluster=devnet`);

  // ═══════════════════════════════════════════════════════════════
  // Summary
  // ═══════════════════════════════════════════════════════════════
  console.log('\n═══ Flow Complete ═══');
  console.log('Project ID:', projectId);
  console.log('Campaign ID:', campaignId);
  console.log('Test Mint:', testMint.toBase58());
  console.log('Authority ATA:', authorityAta.address.toBase58());
  console.log('');
  console.log('Project PDA:', deriveProjectPda(projectId));
  console.log('Mint PDA:', projectMint);
  console.log('Campaign PDA:', deriveCampaignPda(campaignId));
  console.log('Vault PDA:', deriveVaultPda(campaignId));
  console.log('Stats PDA:', deriveStatsPda(campaignId));
  console.log('Platform PDA:', derivePlatformPda());
  console.log('Template PDA:', deriveTemplatePda(templateId));
  console.log('\n✅ US-2.1 + US-2.2 + US-2.3 + activate_campaign complete!');
}

main().catch(err => {
  console.error('\n❌ Error:', err);
  process.exit(1);
});
