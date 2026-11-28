/**
 * Direct Anchor client integration test for CattleToken.
 * Tests the full on-chain flow: register template → create campaign →
 * deposit collateral → activate → invest.
 *
 * Usage: node scripts/test-anchor-direct.mjs
 */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const anchor = require('@coral-xyz/anchor');
const web3 = require('@solana/web3.js');
const bs58 = require('bs58');

// ── Config ──────────────────────────────────────────────────────────────────
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const SECRET_KEY_B58 = 'ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S';
const PROGRAM_ID = new web3.PublicKey('EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd');
const IDL_PATH = './backend/src/solana/cattle_platform.idl.json';
const USDT_MINT = new web3.PublicKey('2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA');

// ── PDA derivation (must match backend/src/solana/pda.ts) ───────────────────
function derivePlatformPda() {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('platform')],
    PROGRAM_ID,
  )[0];
}

function derivePolicyRegistryPda() {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('policy_registry')],
    PROGRAM_ID,
  )[0];
}

function deriveTemplateRegistryPda() {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('template_registry')],
    PROGRAM_ID,
  )[0];
}

function derivePolicyPda(policyId, version) {
  const buf = Buffer.alloc(8);
  buf.writeUInt32LE(policyId, 0);
  const verBuf = Buffer.alloc(8);
  verBuf.writeUInt32LE(version, 0);
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('policy'), buf, verBuf],
    PROGRAM_ID,
  )[0];
}

function deriveTemplatePda(templateId) {
  const buf = Buffer.alloc(8);
  buf.writeUInt32LE(templateId, 0);
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('template'), buf],
    PROGRAM_ID,
  )[0];
}

function deriveProjectPda(projectId) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('project'), Buffer.from(projectId)],
    PROGRAM_ID,
  )[0];
}

function deriveCampaignPda(campaignId) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('campaign'), Buffer.from(campaignId)],
    PROGRAM_ID,
  )[0];
}

function deriveVaultPda(campaignId) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), Buffer.from(campaignId)],
    PROGRAM_ID,
  )[0];
}

function deriveStatsPda(campaignId) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('stats'), Buffer.from(campaignId)],
    PROGRAM_ID,
  )[0];
}

function deriveInvestorPositionPda(campaignId, investor) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('position'), Buffer.from(campaignId), new web3.PublicKey(investor).toBuffer()],
    PROGRAM_ID,
  )[0];
}

function deriveVestingPda(campaignId, investor) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('vesting'), Buffer.from(campaignId), new web3.PublicKey(investor).toBuffer()],
    PROGRAM_ID,
  )[0];
}

function deriveMintPda(projectId) {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('mint'), Buffer.from(projectId)],
    PROGRAM_ID,
  )[0];
}

// ── Setup Anchor ────────────────────────────────────────────────────────────
const connection = new web3.Connection(RPC_URL, 'confirmed');
const secretKey = bs58.default.decode(SECRET_KEY_B58);
const authority = web3.Keypair.fromSecretKey(secretKey);
const wallet = new anchor.Wallet(authority);
const provider = new anchor.AnchorProvider(connection, wallet, { commitment: 'confirmed' });
anchor.setProvider(provider);

const idl = require('../' + IDL_PATH);
const program = new anchor.Program(idl, provider);

const authorityPubkey = authority.publicKey.toBase58();
console.log(`Authority: ${authorityPubkey}`);
console.log(`Program: ${PROGRAM_ID.toBase58()}`);
console.log(`Platform PDA: ${derivePlatformPda().toBase58()}`);

// ── Helpers ─────────────────────────────────────────────────────────────────
function hashStringToU32(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash | 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

let successCount = 0;
let failCount = 0;

async function testStep(name, fn) {
  process.stdout.write(`  ▶ ${name}... `);
  try {
    const result = await fn();
    console.log(`✅ ${result || 'OK'}`);
    successCount++;
    return result;
  } catch (err) {
    console.log(`❌ FAILED`);
    console.error(`    Error: ${err.message}`);
    if (err.logs) console.error(`    Logs: ${err.logs.join('\n    ')}`);
    failCount++;
    return null;
  }
}

// ──── STEP 0: Check authority balance ────
async function run() {
  console.log('\n🔍 Checking authority balance...');
  const balance = await connection.getBalance(authority.publicKey);
  const solBalance = balance / web3.LAMPORTS_PER_SOL;
  console.log(`   Balance: ${solBalance.toFixed(4)} SOL`);
  if (solBalance < 0.5) {
    console.error('   ⚠️ Low balance! Need at least 0.5 SOL for transactions.');
  }

  // Check associated token account for USDT
  const ata = web3.getAssociatedTokenAddressSync(USDT_MINT, authority.publicKey);
  try {
    const ataInfo = await connection.getTokenAccountBalance(ata);
    console.log(`   USDT ATA: ${ata.toBase58()} → ${ataInfo.value.uiAmount} USDT`);
  } catch {
    console.log(`   USDT ATA: ${ata.toBase58()} → NOT FOUND (no USDT balance)`);
  }

  // ──── STEP 1: Register template on-chain ────
  console.log('\n📋 STEP 1: Register template on-chain');
  const TEMPLATE_NAME = 'equity_campaign_e2e';
  const TEMPLATE_ID_NUM = hashStringToU32(TEMPLATE_NAME);
  console.log(`   Template: "${TEMPLATE_NAME}" → numeric ID: ${TEMPLATE_ID_NUM}`);

  const templatePda = deriveTemplatePda(TEMPLATE_ID_NUM);
  const templateExists = await connection.getAccountInfo(templatePda);
  if (templateExists) {
    console.log(`   Template PDA ${templatePda.toBase58()} already exists ✅`);
  } else {
    // Need to register template with a policy. First create a dummy policy.
    const POLICY_ID = 999;
    const POLICY_VERSION = 1;
    const policyPda = derivePolicyPda(POLICY_ID, POLICY_VERSION);
    
    const policyExists = await connection.getAccountInfo(policyPda);
    if (!policyExists) {
      await testStep('Create policy 999/v1', async () => {
        const sig = await program.methods.createPolicy(POLICY_ID, POLICY_VERSION, 0)
          .accounts({
            authority: authority.publicKey,
            platform: derivePlatformPda(),
            policy: policyPda,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();
        return `tx: ${sig}`;
      });
    } else {
      console.log(`   Policy PDA ${policyPda.toBase58()} already exists ✅`);
    }

    await testStep('Register template', async () => {
      const sig = await program.methods.registerTemplate(
        TEMPLATE_ID_NUM, TEMPLATE_NAME, POLICY_ID, POLICY_VERSION
      )
      .accounts({
        authority: authority.publicKey,
        platform: derivePlatformPda(),
        policy: policyPda,
        template: templatePda,
        systemProgram: web3.SystemProgram.programId,
      })
      .rpc();
      return `tx: ${sig}`;
    });
  }

  // ──── STEP 2: Create campaign on-chain ────
  console.log('\n📋 STEP 2: Create campaign on-chain');
  const ts = Date.now();
  const CAMPAIGN_ID = `direct-test-campaign-${ts}`;
  const PROJECT_ID = `solana-project_8bb0c5c0608db8b5e`;
  const NAME = `Direct Test ${ts}`;
  const FUNDING_GOAL = new anchor.BN(500000);
  const MIN_FUNDING_GOAL = new anchor.BN(250000);
  const START_DATE = new anchor.BN(Math.floor(Date.now() / 1000));
  const END_DATE = new anchor.BN(Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 60); // 60 days
  const COLLATERAL_AMOUNT = new anchor.BN(50000);
  const TOKEN_PRICE = new anchor.BN(1);

  const campaignPda = deriveCampaignPda(CAMPAIGN_ID);
  const vaultPda = deriveVaultPda(CAMPAIGN_ID);
  const statsPda = deriveStatsPda(CAMPAIGN_ID);
  const projectPda = deriveProjectPda(PROJECT_ID);
  const mintPda = deriveMintPda(PROJECT_ID);

  // Check campaign PDA doesn't exist
  const campaignExists = await connection.getAccountInfo(campaignPda);
  if (campaignExists) {
    console.log(`   Campaign PDA ${campaignPda.toBase58()} already exists, using different ID`);
    // This shouldn't happen with a unique timestamp-based ID
  }

  await testStep('Create campaign', async () => {
    const sig = await program.methods.createCampaign(
      CAMPAIGN_ID,
      PROJECT_ID,
      TEMPLATE_ID_NUM,
      NAME,
      FUNDING_GOAL,
      MIN_FUNDING_GOAL,
      START_DATE,
      END_DATE,
      authority.publicKey,
      'platform-001',
      COLLATERAL_AMOUNT,
      TOKEN_PRICE,
    )
    .accounts({
      authority: authority.publicKey,
      platform: derivePlatformPda(),
      project: projectPda,
      template: templatePda,
      campaign: campaignPda,
      stats: statsPda,
      vault: vaultPda,
      vaultAuthority: vaultPda,
      collateralMint: USDT_MINT,
      tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      systemProgram: web3.SystemProgram.programId,
    })
    .rpc();
    return sig;
  });

  // ──── STEP 3: Deposit collateral on-chain ────
  console.log('\n📋 STEP 3: Deposit collateral on-chain');
  const authorityAta = web3.getAssociatedTokenAddressSync(USDT_MINT, authority.publicKey);
  
  await testStep('Deposit collateral', async () => {
    const sig = await program.methods.depositCollateral(CAMPAIGN_ID, COLLATERAL_AMOUNT)
      .accounts({
        depositor: authority.publicKey,
        platform: derivePlatformPda(),
        campaign: campaignPda,
        vault: vaultPda,
        depositorAta: authorityAta,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      })
      .rpc();
    return sig;
  });

  // ──── STEP 4: Activate campaign on-chain ────
  console.log('\n📋 STEP 4: Activate campaign on-chain');
  await testStep('Activate campaign', async () => {
    const sig = await program.methods.activateCampaign(CAMPAIGN_ID)
      .accounts({
        authority: authority.publicKey,
        platform: derivePlatformPda(),
        campaign: campaignPda,
      })
      .rpc();
    return sig;
  });

  // ──── STEP 5: Invest on-chain ────
  console.log('\n📋 STEP 5: Invest on-chain');
  const INVEST_AMOUNT = new anchor.BN(100000);
  const vestingPda = deriveVestingPda(CAMPAIGN_ID, authorityPubkey);
  const positionPda = deriveInvestorPositionPda(CAMPAIGN_ID, authorityPubkey);

  await testStep('Invest', async () => {
    const sig = await program.methods.invest(CAMPAIGN_ID, INVEST_AMOUNT)
      .accounts({
        investor: authority.publicKey,
        platform: derivePlatformPda(),
        project: projectPda,
        campaign: campaignPda,
        stats: statsPda,
        vault: vaultPda,
        investorUsdt: authorityAta,
        projectMint: mintPda,
        mintAuthority: mintPda,
        vestingToken: vestingPda,
        vestingAuthority: vestingPda,
        position: positionPda,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        systemProgram: web3.SystemProgram.programId,
      })
      .rpc();
    return sig;
  });

  // ──── SUMMARY ────
  console.log('\n' + '='.repeat(60));
  console.log(`📊 RESULTS: ${successCount} ✅ passed, ${failCount} ❌ failed`);
  console.log(`   Campaign ID: ${CAMPAIGN_ID}`);
  console.log(`   Campaign PDA: ${campaignPda.toBase58()}`);
  console.log(`   Vault PDA: ${vaultPda.toBase58()}`);
  console.log('='.repeat(60));
}

run().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
