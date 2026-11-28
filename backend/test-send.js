/**
 * Direct on-chain flow test using the SAME send() pattern as SolanaAnchorClientService
 * Build instructions manually with correct writable flags from IDL
 */
const anchor = require('@coral-xyz/anchor');
const web3 = require('@solana/web3.js');
const { getAssociatedTokenAddressSync } = require('@solana/spl-token');
const bs58 = require('bs58');

const RPC_URL = 'https://api.devnet.solana.com';
const SECRET_KEY_B58 = 'ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S';
const PROGRAM_ID = new web3.PublicKey('EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd');
const USDT_MINT = new web3.PublicKey('2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA');
const idl = require('./src/solana/cattle_platform.idl.json');

function pda(seeds) { return web3.PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0]; }
function u32buf(n) { const b = Buffer.alloc(4); b.writeUInt32LE(n, 0); return b; }
function hashU32(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }

// PDA derivations
const platformPda = pda([Buffer.from('platform_registry')]);
const policyRegistryPda = pda([Buffer.from('policy_registry')]);
const templateRegistryPda = pda([Buffer.from('template_registry')]);

async function buildAndSend(program, methodName, args, accountsMap, idlIx) {
  // Convert snake_case to camelCase for program.methods
  const camel = methodName.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  // Build instruction
  const ixn = await program.methods[camel](...args)
    .accounts(accountsMap)
    .instruction();
  // Apply account flags from IDL (same as send() in anchor-client.service.ts)
  for (let i = 0; i < idlIx.accounts.length; i++) {
    ixn.keys[i].isWritable = idlIx.accounts[i].isMut;
    ixn.keys[i].isSigner = idlIx.accounts[i].isSigner;
  }
  const tx = new web3.Transaction().add(ixn);
  const sig = await web3.sendAndConfirmTransaction(program.provider.connection, tx, [program.provider.wallet.payer], { skipPreflight: false });
  console.log('  Signature:', sig);
  return sig;
}

async function main() {
  const secret = bs58.default.decode(SECRET_KEY_B58);
  const authority = web3.Keypair.fromSecretKey(secret);
  const wallet = new anchor.Wallet(authority);
  const provider = new anchor.AnchorProvider(new web3.Connection(RPC_URL, 'confirmed'), wallet, { commitment: 'confirmed' });
  anchor.setProvider(provider);
  const program = new anchor.Program(idl, provider);

  const AUTH = authority.publicKey.toBase58();
  console.log('Authority:', AUTH);
  const bal = await provider.connection.getBalance(authority.publicKey);
  console.log('Balance:', (bal / web3.LAMPORTS_PER_SOL).toFixed(4), 'SOL');

  const ata = getAssociatedTokenAddressSync(USDT_MINT, authority.publicKey);
  try {
    const ai = await provider.connection.getTokenAccountBalance(ata);
    console.log('USDT:', ai.value.uiAmount, '(ATA:', ata.toBase58(), ')');
  } catch { console.log('USDT ATA not found'); }

  function getIxl(name) {
    return idl.instructions.find(i => i.name === name);
  }

  let pass = 0, fail = 0;
  async function step(name, fn) {
    process.stdout.write('  ' + name + '... ');
    try {
      const r = await fn();
      console.log('OK');
      pass++;
      return r;
    } catch (e) {
      console.log('FAIL');
      console.log('    ' + e.message);
      if (e.logs) console.log('    ' + e.logs.join('\n    '));
      fail++;
      return null;
    }
  }

  const TID = hashU32('equity_campaign_e2e');
  const templatePda = pda([Buffer.from('template_registry'), u32buf(TID)]);

  // Check if template already exists
  let te = await provider.connection.getAccountInfo(templatePda);
  if (te) {
    console.log('\nTemplate already exists, skipping steps 1-2');
  } else {
    console.log('\n--- Steps 1-2: Policy + Template ---');
    const PID = 999, PV = 1;
    const policyPda = pda([Buffer.from('policy_registry'), u32buf(PID), u32buf(PV)]);
    let pe = await provider.connection.getAccountInfo(policyPda);

    if (!pe) {
      await step('Create policy', () => buildAndSend(program, 'create_policy', [PID, PV, 0], {
        authority: authority.publicKey,
        platform: platformPda,
        policy: policyPda,
        systemProgram: web3.SystemProgram.programId,
      }, getIxl('create_policy')));
    } else { console.log('  Policy 999/v1 already exists'); }

    await step('Register template', () => buildAndSend(program, 'register_template', [TID, 'equity_campaign_e2e', PID, PV], {
      authority: authority.publicKey,
      platform: platformPda,
      policy: policyPda,
      template: templatePda,
      systemProgram: web3.SystemProgram.programId,
    }, getIxl('register_template')));
  }

  // Create campaign
  const ts = Date.now();
  const CID = 'send-test-' + ts;
  const PID2 = 'solana-project_8bb0c5c0608db8b5e';
  const projectPda = pda([Buffer.from('project'), Buffer.from(PID2)]);
  const campaignPda = pda([Buffer.from('campaign'), Buffer.from(CID)]);
  const vaultPda = pda([Buffer.from('vault'), Buffer.from(CID)]);
  const statsPda = pda([Buffer.from('stats'), Buffer.from(CID)]);
  const mintPda = pda([Buffer.from('mint'), Buffer.from(PID2)]);

  console.log('\n--- Step 3: Create Campaign ---');
  const now = Math.floor(Date.now() / 1000);
  await step('Create campaign', () => buildAndSend(program, 'create_campaign', [
    CID, PID2, TID, 'Send Test ' + ts,
    new anchor.BN(500000), new anchor.BN(250000),
    new anchor.BN(now), new anchor.BN(now + 60 * 60 * 24 * 60),
    authority.publicKey, 'platform-001', new anchor.BN(50000), new anchor.BN(1)
  ], {
    authority: authority.publicKey,
    platform: platformPda,
    project: projectPda,
    template: templatePda,
    campaign: campaignPda,
    stats: statsPda,
    vault: vaultPda,
    vaultAuthority: vaultPda,
    collateralMint: USDT_MINT,
    tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
    systemProgram: web3.SystemProgram.programId,
  }, getIxl('create_campaign')));

  console.log('\n--- Step 4: Deposit Collateral ---');
  await step('Deposit collateral', () => buildAndSend(program, 'deposit_collateral', [CID, new anchor.BN(50000)], {
    depositor: authority.publicKey,
    platform: platformPda,
    campaign: campaignPda,
    vault: vaultPda,
    depositorAta: ata,
    tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
  }, getIxl('deposit_collateral')));

  console.log('\n--- Step 5: Activate Campaign ---');
  await step('Activate campaign', () => buildAndSend(program, 'activate_campaign', [CID], {
    authority: authority.publicKey,
    platform: platformPda,
    campaign: campaignPda,
  }, getIxl('activate_campaign')));

  console.log('\n--- Step 6: Invest ---');
  const vestingPda = pda([Buffer.from('vesting'), Buffer.from(CID), authority.publicKey.toBuffer()]);
  const vestingStatePda = pda([Buffer.from('vesting_state'), Buffer.from(CID), authority.publicKey.toBuffer()]);
  const positionPda = pda([Buffer.from('position'), Buffer.from(CID), authority.publicKey.toBuffer()]);
  await step('Invest', () => buildAndSend(program, 'invest', [CID, new anchor.BN(100000)], {
    investor: authority.publicKey,
    platform: platformPda,
    project: projectPda,
    campaign: campaignPda,
    stats: statsPda,
    vault: vaultPda,
    investorUsdt: ata,
    projectMint: mintPda,
    mintAuthority: mintPda,
    vestingToken: vestingPda,
    vestingAuthority: vestingPda,
    vesting: vestingStatePda,
    position: positionPda,
    tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
    systemProgram: web3.SystemProgram.programId,
  }, getIxl('invest')));

  console.log('\n=========================================');
  console.log('RESULTS: ' + pass + ' passed, ' + fail + ' failed');
  console.log('Campaign ID:', CID);
  console.log('Campaign PDA:', campaignPda.toBase58());
}

main().catch(e => { console.error('\nFATAL:', e.message); if (e.logs) console.error(e.logs.join('\n')); process.exit(1); });
