/**
 * test-create-campaign.ts
 *
 * Test for US-2.2: Create a campaign linked to a project.
 * Run AFTER initialize-platform.ts and setup-policy-and-template.ts.
 *
 * This script creates a fresh project (US-2.1) and then creates a campaign
 * linked to it (US-2.2).
 *
 * Usage:
 *   $env:SOLANA_RPC_URL="https://api.devnet.solana.com"
 *   $env:SOLANA_AUTHORITY_SECRET_KEY="<base58>"
 *   $env:SOLANA_PROGRAM_ID="EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd"
 *   npm run build && node dist/solana/test-create-campaign.js
 */
import * as anchor from '@coral-xyz/anchor';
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
import {PublicKey} from '@solana/web3.js';

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

async function main() {
  const rpcUrl = requireEnv('SOLANA_RPC_URL');
  const secretKey = requireEnv('SOLANA_AUTHORITY_SECRET_KEY');
  const programId = requireEnv('SOLANA_PROGRAM_ID');

  console.log('── Test: Create Campaign (US-2.2) ──');
  console.log('RPC:', rpcUrl);
  console.log('Program ID:', programId);

  const client = await SolanaAnchorClientService.load(
    {rpcUrl, authoritySecretKeyBase58: secretKey, commitment: 'confirmed'},
    idl,
  );

  const authority = client.getAuthority()!.toBase58();
  console.log('Authority:', authority);

  // ── Step 1: Create a fresh project (US-2.1) ──
  const ts = Date.now();
  const projectId = `campaign-test-${ts}`;
  const platformId = 'cattle-platform-v1';

  console.log('\n── Step 1: Creating Project ──');
  console.log('Project ID:', projectId);

  const projectMint = deriveMintPda(projectId);

  const createProjSig = await client.createProject(
    projectId,
    'Campaign Test Project',
    'CTP',
    new anchor.BN(10_000_000),   // supply (u64)
    9,                            // decimals (u8)
    authority,                    // project authority
    platformId,
    'https://example.com/campaign-test.json',
    new anchor.BN(100),           // token price (u64)
    projectMint,                  // collateral mint (= project's own mint)
  );

  console.log('✅ Project created!');
  console.log('Tx:', `https://explorer.solana.com/tx/${createProjSig}?cluster=devnet`);
  console.log('Project PDA:', deriveProjectPda(projectId));
  console.log('Mint PDA:', projectMint);

  // ── Step 2: Create Campaign (US-2.2) ──
  const campaignId = `campaign-${ts}`;
  const templateId = 1; // "Public Equity Round" from setup-policy-and-template

  // Campaign dates: start 1 hour ago, end 30 days from now
  const now = Math.floor(Date.now() / 1000);
  const startDate = now - 3600;        // 1 hour ago (already started)
  const endDate = now + 30 * 86400;    // 30 days from now

  console.log('\n── Step 2: Creating Campaign ──');
  console.log('Campaign ID:', campaignId);
  console.log('Template ID:', templateId);
  console.log('Name: Public Equity Round 1');
  console.log('Funding Goal: 50_000 USDC');
  console.log('Min Funding Goal: 10_000 USDC');
  console.log('Start Date:', new Date(startDate * 1000).toISOString());
  console.log('End Date:', new Date(endDate * 1000).toISOString());
  console.log('Collateral Amount: 5_000 tokens');
  console.log('Token Price: 2 USDC');

  const createCampaignSig = await client.createCampaign(
    campaignId,
    projectId,
    templateId,
    'Public Equity Round 1',
    new anchor.BN(50_000),           // funding goal (u64, USDC cents?)
    new anchor.BN(10_000),           // min funding goal (u64)
    new anchor.BN(startDate),        // start date (i64 timestamp)
    new anchor.BN(endDate),          // end date (i64 timestamp)
    authority,                        // campaign authority
    platformId,
    new anchor.BN(5_000),            // collateral amount (u64)
    new anchor.BN(2),                // token price (u64)
    projectMint,                     // collateral mint
  );

  console.log('✅ Campaign created!');
  console.log('Tx:', `https://explorer.solana.com/tx/${createCampaignSig}?cluster=devnet`);

  // Print all derived addresses for verification
  console.log('\n── Derived Addresses ──');
  console.log('Platform PDA:', derivePlatformPda());
  console.log('Project PDA:', deriveProjectPda(projectId));
  console.log('Template PDA:', deriveTemplatePda(templateId));
  console.log('Campaign PDA:', deriveCampaignPda(campaignId));
  console.log('Stats PDA:', deriveStatsPda(campaignId));
  console.log('Vault PDA:', deriveVaultPda(campaignId));
  console.log('Vault Authority PDA:', deriveVaultPda(campaignId));
  console.log('Collateral Mint:', projectMint);
  console.log('Token Program:', anchor.utils.token.TOKEN_PROGRAM_ID.toBase58());

  console.log('\n✅ US-2.2 complete!');
}

main().catch(err => {
  console.error('\n❌ Error:', err);
  process.exit(1);
});
