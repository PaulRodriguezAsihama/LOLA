// Direct on-chain flow test using SolanaAnchorClientService
import {SolanaAnchorClientService} from './src/solana/anchor-client.service.ts';
import idl from './src/solana/cattle_platform.idl.json' assert { type: 'json' };

// FNV-1a 32-bit hash (matches solana-campaign.service.ts)
function hashU32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

async function main() {
  console.log('Loading SolanaAnchorClientService...');
  const client = await SolanaAnchorClientService.load({
    rpcUrl: 'https://api.devnet.solana.com',
    authoritySecretKeyBase58: 'ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S',
    commitment: 'confirmed',
  }, idl);

  const auth = client.getAuthority().toBase58();
  console.log('Authority:', auth);

  const bal = await client.connection.getBalance(client.getAuthority());
  console.log('Balance:', (bal / 1e9).toFixed(4), 'SOL');

  // 1. Create policy (id=999, version=1, kind=0)
  console.log('\n--- Step 1: Create Policy ---');
  const sig1 = await client.createPolicy(999, 1, 0);
  console.log('Policy created! Signature:', sig1);
  console.log('Explorer: https://explorer.solana.com/tx/' + sig1 + '?cluster=devnet');

  // 2. Register template
  console.log('\n--- Step 2: Register Template ---');
  const TID = hashU32('equity_campaign_e2e');
  console.log('Template ID:', TID);
  const sig2 = await client.registerTemplate(TID, 'equity_campaign_e2e', 999, 1);
  console.log('Template registered! Signature:', sig2);

  // 3. Create campaign
  console.log('\n--- Step 3: Create Campaign ---');
  const ts = Date.now();
  const CID = 'flow-test-' + ts;
  const sig3 = await client.createCampaign(
    CID,
    'solana-project_8bb0c5c0608db8b5e',
    TID,
    'Flow Test ' + ts,
    500000,   // fundingGoal
    250000,   // minFundingGoal
    Math.floor(Date.now() / 1000),  // startDate (now)
    Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 60,  // endDate (+60 days)
    auth,     // authority
    'platform-001', // platformId
    50000,    // collateralAmount
    1,        // tokenPrice
    '2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA',  // collateralMint (USDT)
  );
  console.log('Campaign created! Signature:', sig3);
  console.log('Campaign ID:', CID);

  // 4. Deposit collateral
  console.log('\n--- Step 4: Deposit Collateral ---');
  const ata = client.deriveAta(auth, '2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA');
  console.log('ATA:', ata);
  const sig4 = await client.depositCollateral(CID, 50000, ata);
  console.log('Collateral deposited! Signature:', sig4);

  // 5. Activate campaign
  console.log('\n--- Step 5: Activate Campaign ---');
  const sig5 = await client.activateCampaign(CID);
  console.log('Campaign activated! Signature:', sig5);

  // 6. Invest
  console.log('\n--- Step 6: Invest ---');
  const sig6 = await client.invest(CID, 'solana-project_8bb0c5c0608db8b5e', 100000, ata, auth);
  console.log('Investment! Signature:', sig6);

  console.log('\n=======================================');
  console.log('ALL 6 STEPS SUCCESSFUL!');
  console.log('Campaign ID:', CID);
  console.log('=======================================');
}

main().catch(e => {
  console.error('\nFAILED:', e.message);
  if (e.logs) console.error(e.logs.join('\n'));
  process.exit(1);
});
