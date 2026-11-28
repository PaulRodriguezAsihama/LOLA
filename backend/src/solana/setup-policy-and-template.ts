/**
 * setup-policy-and-template.ts
 *
 * Creates an initial policy and registers campaign templates on-chain.
 * Must be run AFTER initialize-platform.ts (US-1.1), since it reads the
 * PlatformRegistry PDA.
 *
 * Usage:
 *   $env:SOLANA_RPC_URL="https://api.devnet.solana.com"
 *   $env:SOLANA_AUTHORITY_SECRET_KEY="<base58>"
 *   $env:SOLANA_PROGRAM_ID="EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd"
 *   npm run build && node dist/solana/setup-policy-and-template.js
 */
import {Connection, PublicKey, LAMPORTS_PER_SOL} from '@solana/web3.js';
import {SolanaAnchorClientService} from './anchor-client.service';
import idl from './cattle_platform.idl.json';
import {derivePolicyPda, deriveTemplatePda} from './pda';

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

  console.log('── Policy & Template Setup ──');
  console.log('RPC:', rpcUrl);
  console.log('Program ID:', programId);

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

  // ── Check balance ────────────────────────────────────────────────────
  const authBal = await client.connection.getBalance(
    new PublicKey(client.getAuthority()!),
  );
  console.log(`Authority balance: ${authBal / LAMPORTS_PER_SOL} SOL`);

  // ═════════════════════════════════════════════════════════════════════
  // STEP 1: Create Policy (US-1.2)
  // ═════════════════════════════════════════════════════════════════════
  const policyId = 1;
  const policyVersion = 1;
  // kind: 0 = Public Equity, 1 = Private, 2 = Hybrid (matches Rust enum)
  const policyKind = 0;

  console.log('\n── Step 1: Create Policy ──');
  console.log(`Policy ID: ${policyId}, Version: ${policyVersion}, Kind: ${policyKind}`);

  try {
    const sig1 = await client.createPolicy(policyId, policyVersion, policyKind);
    console.log('✅ Policy created!');
    console.log(`Tx: https://explorer.solana.com/tx/${sig1}?cluster=devnet`);
  } catch (err: any) {
    // It might already exist — safe to ignore
    console.log('ℹ️  Policy creation result:', err.message ?? err);
    console.log('   (May already exist — continuing...)');
  }

  // ═════════════════════════════════════════════════════════════════════
  // STEP 2: Register Campaign Template (US-1.3) - templateId = 1
  // ═════════════════════════════════════════════════════════════════════
  const templateId = 1;
  const templateName = 'Public Equity Round';

  console.log('\n── Step 2: Register Template (templateId=1) ──');
  console.log(`Template ID: ${templateId}, Name: "${templateName}"`);
  console.log(`Bound to Policy ID: ${policyId}, Version: ${policyVersion}`);

  try {
    const sig2 = await client.registerTemplate(
      templateId,
      templateName,
      policyId,
      policyVersion,
    );
    console.log('✅ Template registered!');
    console.log(`Tx: https://explorer.solana.com/tx/${sig2}?cluster=devnet`);
  } catch (err: any) {
    console.log('ℹ️  Template registration result:', err.message ?? err);
    console.log('   (May already exist — continuing...)');
  }

  // ═════════════════════════════════════════════════════════════════════
  // STEP 3: Register E2E Template (templateId = 3437298672, equity_campaign_e2e)
  // ═════════════════════════════════════════════════════════════════════
  const e2eTemplateId = 3437298672;
  const e2eTemplateName = 'equity_campaign_e2e';

  console.log('\n── Step 3: Register E2E Template (templateId=3437298672) ──');
  console.log(`Template ID: ${e2eTemplateId}, Name: "${e2eTemplateName}"`);
  console.log(`Bound to Policy ID: ${policyId}, Version: ${policyVersion}`);

  try {
    const sig3 = await client.registerTemplate(
      e2eTemplateId,
      e2eTemplateName,
      policyId,
      policyVersion,
    );
    console.log('✅ E2E Template registered!');
    console.log(`Tx: https://explorer.solana.com/tx/${sig3}?cluster=devnet`);
  } catch (err: any) {
    console.log('ℹ️  E2E Template registration result:', err.message ?? err);
    console.log('   (May already exist — continuing...)');
  }

  console.log('\n── Setup complete ──');
  console.log(`Policy PDA: ${derivePolicyPda(policyId, policyVersion)}`);
  console.log(`Template PDA (id=1): ${deriveTemplatePda(templateId)}`);
  console.log(`Template PDA (id=3437298672): ${deriveTemplatePda(e2eTemplateId)}`);
}

main().catch(err => {
  console.error('\n❌ Setup failed:', err);
  process.exit(1);
});
