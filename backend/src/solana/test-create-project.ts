/**
 * test-create-project.ts
 *
 * Quick test for US-2.1: Create a project with its own SPL Token mint.
 * Run AFTER initialize-platform.ts and setup-policy-and-template.ts.
 *
 * Usage:
 *   $env:SOLANA_RPC_URL="https://api.devnet.solana.com"
 *   $env:SOLANA_AUTHORITY_SECRET_KEY="<base58>"
 *   $env:SOLANA_PROGRAM_ID="EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd"
 *   npm run build && node dist/solana/test-create-project.js
 */
import * as anchor from '@coral-xyz/anchor';
import {SolanaAnchorClientService} from './anchor-client.service';
import idl from './cattle_platform.idl.json';

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

async function main() {
  const rpcUrl = requireEnv('SOLANA_RPC_URL');
  const secretKey = requireEnv('SOLANA_AUTHORITY_SECRET_KEY');
  const programId = requireEnv('SOLANA_PROGRAM_ID');

  console.log('── Test: Create Project (US-2.1) ──');
  console.log('RPC:', rpcUrl);
  console.log('Program ID:', programId);

  const client = await SolanaAnchorClientService.load(
    {rpcUrl, authoritySecretKeyBase58: secretKey, commitment: 'confirmed'},
    idl,
  );

  const authority = client.getAuthority()!.toBase58();
  console.log('Authority:', authority);

  // Create a unique project ID using timestamp to avoid collisions
  const ts = Date.now();
  const projectId = `pilot-${ts}`;
  const platformId = 'cattle-platform-v1';

  console.log('\n── Creating Project ──');
  console.log('Project ID:', projectId);
  console.log('Name: Pilot Project');
  console.log('Symbol: PILOT');
  console.log('Supply: 1_000_000 tokens');
  console.log('Decimals: 9');

  const sig = await client.createProject(
    projectId,
    'Pilot Project',
    'PILOT',
    new anchor.BN(1_000_000),  // supply (u64)
    9,                          // decimals (u8)
    authority,                  // project authority
    platformId,
    'https://example.com/pilot.json',
    new anchor.BN(100),         // token price (u64, 100 USD cents = $1)
    '',                         // collateralMint (unused in create_project)
  );

  console.log('✅ Project created!');
  console.log('Tx:', `https://explorer.solana.com/tx/${sig}?cluster=devnet`);
}

main().catch(err => {
  console.error('\n❌ Error:', err);
  process.exit(1);
});
