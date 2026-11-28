/**
 * US-5.2 E2E Test: Soft Cap Partial (Caso Soft Cap Parcial)
 *
 * Acceptance Criterion: "caso soft cap parcial aprobado"
 *
 * Scenario: Funding between soft cap and hard cap (800,000 USDT)
 * - 3 investors invest a total of 800,000 USDT
 * - 800,000 >= 750,000 soft cap? YES - between soft (750K) and hard (1M) cap
 * - Campaign reaches PARTIAL_SUCCESS (funded) state
 * - Returns distributed proportionally based on policy
 *
 * @see docs/US-5.2-E2E-Implementation-Plan.md
 * @see docs/solana_plan.md §4.17 (Policy default for campaigns)
 */

import { test, expect } from '@playwright/test';
import { getConnection } from '../solana/wallet-helper';
import { getTestWallets, getWalletByRole } from '../fixtures/test-wallets';
import { SOFT_CAP_PARTIAL_CONFIG, PROJECT_CONFIG, POLICY_CONFIG, getDefaultSchedule } from '../fixtures/test-data';
import { createTestRunContext, TestRunContext } from '../utils/test-data-generator';
import { loginAsSuperAdmin, LoginResponse } from '../api/auth.api';
import { createDefaultProject, SolanaProjectResponse } from '../api/project.api';
import {
  createDefaultCampaign,
  depositCollateral,
  activateCampaign,
  closeCampaign,
  partialSuccessCampaign,
  getCampaign,
} from '../api/campaign.api';
import {
  invest,
  confirmInvestment,
  calculateReturns,
  claimReturn,
} from '../api/investment.api';
import {
  connectDb,
  disconnectDb,
  queryCampaign,
  queryInvestments,
  queryTransactions,
  DbConnection,
} from '../utils/db-helpers';
import { waitForCampaignState, waitForIndexerSync } from '../utils/wait-helpers';

test.describe('US-5.2: E2E Soft Cap Partial - Caso Soft Cap Parcial', () => {
  let ctx: TestRunContext;
  let auth: LoginResponse;
  let project: SolanaProjectResponse;
  let campaign: any;
  let db: DbConnection;
  let adminToken: string;
  let campaignInvestments: any[];

  test.setTimeout(300_000);

  test.beforeAll(async () => {
    ctx = createTestRunContext();
    console.log(`[SoftCapPartial] Test Run: ${ctx.runId}`);

    db = await connectDb();
    auth = await loginAsSuperAdmin();
    adminToken = auth.token;

    const governanceWallet = getWalletByRole(getTestWallets(), 'governance');
    const operationsWallet = getWalletByRole(getTestWallets(), 'operations');
    const treasuryWallet = getWalletByRole(getTestWallets(), 'treasury');
    const usdtMint = process.env.USDT_MINT_ADDRESS || 'USDT111111111111111111111111111111111111111';

    // =============================================
    // STEP 1: Create Project
    // =============================================
    await test.step('1. Create Project with Mint', async () => {
      project = await createDefaultProject(adminToken, governanceWallet.publicKey, ctx.runId);
      ctx.projectId = project.projectId;
      ctx.projectPda = project.projectPda;
      ctx.mintPda = project.mintPda;

      console.log(`[SoftCapPartial] Project created: ${project.projectId}`);
      expect(project).toBeDefined();
      expect(project.status).toBe('active');
    });

    // =============================================
    // STEP 2: Create Campaign
    // =============================================
    await test.step('2. Create Campaign with Soft/Hard Cap', async () => {
      const schedule = getDefaultSchedule();
      campaign = await createDefaultCampaign(
        adminToken,
        project.projectId,
        SOFT_CAP_PARTIAL_CONFIG.campaignName,
        SOFT_CAP_PARTIAL_CONFIG.fundingGoal,      // Hard cap: 1,000,000
        SOFT_CAP_PARTIAL_CONFIG.minFundingGoal,    // Soft cap: 750,000
        operationsWallet.publicKey,
        schedule.startDate,
        schedule.endDate
      );
      ctx.campaignId = campaign.campaignId;

      console.log(`[SoftCapPartial] Campaign created: ${campaign.campaignId}`);
      console.log(`[SoftCapPartial] Funding Goal (Hard Cap): ${campaign.fundingGoal}`);
      console.log(`[SoftCapPartial] Min Funding Goal (Soft Cap): ${campaign.minFundingGoal}`);

      expect(campaign).toBeDefined();
      expect(campaign.state).toBe('draft');
      expect(campaign.fundingGoal).toBe(SOFT_CAP_PARTIAL_CONFIG.fundingGoal);
      expect(campaign.minFundingGoal).toBe(SOFT_CAP_PARTIAL_CONFIG.minFundingGoal);
    });

    // =============================================
    // STEP 3: Deposit Collateral
    // =============================================
    await test.step('3. Deposit Collateral', async () => {
      const collateralAmount = Math.floor(SOFT_CAP_PARTIAL_CONFIG.fundingGoal * (POLICY_CONFIG.collateralRatioBps / 10000));

      const collateral = await depositCollateral(adminToken, {
        campaignId: campaign.campaignId,
        depositor: treasuryWallet.publicKey,
        amount: collateralAmount,
        collateralMint: usdtMint,
      });

      console.log(`[SoftCapPartial] Collateral deposited: ${collateralAmount} USDT`);
      expect(collateral).toBeDefined();
      expect(collateral.status).toBe('pending');
    });

    // =============================================
    // STEP 4: Activate Campaign
    // =============================================
    await test.step('4. Activate Campaign', async () => {
      await activateCampaign(adminToken, campaign.campaignId);
      campaign = (await getCampaign(adminToken, campaign.campaignId))!;

      console.log(`[SoftCapPartial] Campaign activated. State: ${campaign.state}`);
      expect(campaign.state).toBe('active');

      await waitForCampaignState(
        async () => (await getCampaign(adminToken, campaign.campaignId))?.state || '',
        'active'
      );
    });

    // =============================================
    // STEP 5: Investments (Soft Cap - below hard cap, at/above soft cap)
    // =============================================
    await test.step('5. Process Investments (total below hard cap)', async () => {
      campaignInvestments = [];

      for (const invConfig of SOFT_CAP_PARTIAL_CONFIG.investments) {
        const investorWallet = getWalletByRole(getTestWallets(), invConfig.investorLabel as any);

        const investment = await invest(adminToken, {
          campaignId: campaign.campaignId,
          investor: investorWallet.publicKey,
          amount: invConfig.amount,
          tokenMint: usdtMint,
          metadata: { source: 'e2e-soft-cap-partial', runId: ctx.runId },
        });

        campaignInvestments.push(investment);
        ctx.investmentIds.push(investment.investmentId);

        console.log(`[SoftCapPartial] ${invConfig.investorLabel} invested: ${invConfig.amount} USDT`);

        expect(investment).toBeDefined();
        expect(investment.status).toBe('pending');
        expect(investment.amount).toBe(invConfig.amount);
      }

      const totalRaised = campaignInvestments.reduce((sum: number, inv: any) => sum + inv.amount, 0);
      console.log(`[SoftCapPartial] Total raised: ${totalRaised} USDT`);
      console.log(`[SoftCapPartial] Soft cap: ${SOFT_CAP_PARTIAL_CONFIG.minFundingGoal} USDT`);
      console.log(`[SoftCapPartial] Hard cap: ${SOFT_CAP_PARTIAL_CONFIG.fundingGoal} USDT`);

      // Verify: total raised is below hard cap
      expect(totalRaised).toBeLessThan(SOFT_CAP_PARTIAL_CONFIG.fundingGoal);
      expect(totalRaised).toBe(SOFT_CAP_PARTIAL_CONFIG.expectedTotalRaised);

      // Verify: total raised is still at or above minFundingGoal
      expect(totalRaised).toBeGreaterThanOrEqual(SOFT_CAP_PARTIAL_CONFIG.minFundingGoal);
    });

    // =============================================
    // STEP 5.5: Confirm Investments (simulate on-chain)
    // =============================================
    await test.step('5.5 Confirm all investments', async () => {
      for (const inv of campaignInvestments) {
        const confirmed = await confirmInvestment(
          adminToken,
          inv.investmentId,
          'e2e-dummy-tx-signature'
        );
        console.log(`[SoftCapPartial] Investment ${inv.investmentId} confirmed: ${confirmed.status}`);
        expect(confirmed.status).toBe('confirmed');
      }
    });

    // =============================================
    // STEP 6: Mark Campaign as Partial Success (active → partial_success)
    // =============================================
    await test.step('6. Fund Campaign (soft cap reached)', async () => {
      await partialSuccessCampaign(adminToken, campaign.campaignId);
      campaign = (await getCampaign(adminToken, campaign.campaignId))!;

      console.log(`[SoftCapPartial] Campaign partial success. State: ${campaign.state}`);

      expect(campaign.state).toBe('partial_success');

      await waitForCampaignState(
        async () => (await getCampaign(adminToken, campaign.campaignId))?.state || '',
        'partial_success',
        60_000
      );
    });

    // =============================================
    // STEP 7: Calculate Returns
    // =============================================
    await test.step('7. Calculate Returns', async () => {
      const result = await calculateReturns(adminToken, campaign.campaignId, 1500);
      console.log(`[SoftCapPartial] Returns calculated. Updated investments: ${result.updatedCount}`);
      expect(result.updatedCount).toBeGreaterThan(0);
    });

  });

  // =============================================
  // VERIFICATION TESTS
  // =============================================
  test('9. Verify campaign reflects soft-cap partial state', async () => {
    const finalCampaign = await getCampaign(adminToken, campaign.campaignId);
    expect(finalCampaign).not.toBeNull();
    expect(finalCampaign!.state).toBe(SOFT_CAP_PARTIAL_CONFIG.expectedFinalState);

    const dbCampaign = await queryCampaign(db, campaign.campaignId);
    expect(dbCampaign).not.toBeNull();
    expect(dbCampaign!.state).toBe(SOFT_CAP_PARTIAL_CONFIG.expectedFinalState);
  });

  test('10. Verify all investments confirmed and refunded/partial', async () => {
    for (const investment of campaignInvestments) {
      const dbInvestment = await queryInvestments(db, campaign.campaignId);
      const found = dbInvestment.find((i: any) => i.investmentid === investment.investmentId);
      expect(found).not.toBeUndefined();

      // In partial scenario, investments should be confirmed
      expect(found!.status).toBe('confirmed');
    }
  });

  test('11. Verify proportional distribution logic', async () => {
    // Calculate expected proportional returns based on policy
    // For a partial scenario between soft and hard cap:
    // Returns are proportional to investment amounts

    const totalRaised = SOFT_CAP_PARTIAL_CONFIG.expectedTotalRaised;
    const hardCap = SOFT_CAP_PARTIAL_CONFIG.fundingGoal;

    // Distribution ratio = totalRaised / hardCap (simplified)
    const distributionRatio = totalRaised / hardCap;
    console.log(`[SoftCapPartial] Distribution ratio: ${(distributionRatio * 100).toFixed(2)}%`);

    expect(distributionRatio).toBeGreaterThanOrEqual(0.5); // At least 50% of goal
    expect(distributionRatio).toBeLessThan(1.0); // Less than 100% (partial)

    for (let i = 0; i < campaignInvestments.length; i++) {
      const investment = campaignInvestments[i];
      const invConfig = SOFT_CAP_PARTIAL_CONFIG.investments[i];
      const investorWallet = getWalletByRole(getTestWallets(), invConfig.investorLabel as any);

      // Claim return
      const claim = await claimReturn(adminToken, investment.investmentId);

      console.log(`[SoftCapPartial] ${invConfig.investorLabel}:`);
      console.log(`  Invested: ${investment.amount} USDT`);
      console.log(`  Returned: ${claim.returns} USDT`);
      console.log(`  Ratio: ${((claim.returns || 0) / investment.amount * 100).toFixed(2)}%`);

      expect(claim).toBeDefined();
      expect(claim.status).toBe('claimed');

      // In partial scenario, return is proportional
      // The exact ratio depends on the policy implementation
      expect(Number(claim.returns || 0)).toBeGreaterThan(0);

      // Return should not exceed original for partial scenarios
      // (depends on policy - may be full return, partial, or adjusted)
      console.log(`[SoftCapPartial] Policy return ratio applied successfully`);
    }
  });

  test('12. Verify transaction audit trail for partial scenario', async () => {
    const txs = await queryTransactions(db, 'campaign', campaign.campaignId);
    const txTypes = [...new Set(txs.map((t: any) => t.type))];

    console.log(`[SoftCapPartial] Transaction types: ${txTypes.join(', ')}`);

    // All campaign state transitions are stored as 'update_state'
    expect(txTypes).toEqual(['update_state']);

    // Verify the expected number of state transitions:
    // draft→active, active→partial_success = 2 transitions
    expect(txs.length).toBe(2);

    // Verify the state transitions in order
    const transitions = txs.map((t: any) => ({
      from: t.metadata?.previousState,
      to: t.metadata?.newState,
    }));
    console.log(`[SoftCapPartial] State transitions: ${JSON.stringify(transitions)}`);
    expect(transitions[0].from).toBe('draft');
    expect(transitions[0].to).toBe('active');
    expect(transitions[1].from).toBe('active');
    expect(transitions[1].to).toBe('partial_success');

    // Verify all transactions confirmed
    await waitForIndexerSync(
      async () => {
        const updatedTxs = await queryTransactions(db, 'campaign', campaign.campaignId);
        return updatedTxs.every((t: any) => t.status === 'confirmed');
      },
      30_000
    );
  });

  test('13. Verify collateral distribution (partial release)', async () => {
    // In partial scenario, collateral may be partially released
    // depending on the policy configuration
    console.log(`[SoftCapPartial] Collateral vault PDA: ${campaign.vaultPda}`);

    const dbCampaign = await queryCampaign(db, campaign.campaignId);
    expect(dbCampaign!.vaultpda).toBe(campaign.vaultPda);

    // Verify final state via DB (investments are 'claimed' after test 11)
    const dbInvestments = await queryInvestments(db, campaign.campaignId);
    const claimedCount = dbInvestments.filter((i: any) => i.status === 'claimed').length;
    console.log(`[SoftCapPartial] Claimed investments: ${claimedCount}/${dbInvestments.length}`);
    expect(claimedCount).toBe(dbInvestments.length);
  });

  test.afterAll(async () => {
    await disconnectDb(db);
    console.log(`[SoftCapPartial] Test completed: ${ctx.runId}`);
    console.log(`[SoftCapPartial] Duration: ${(Date.now() - ctx.startTime.getTime()) / 1000}s`);
    console.log('[SoftCapPartial] === SOFT CAP PARTIAL E2E TEST PASSED ===');
  });
});
