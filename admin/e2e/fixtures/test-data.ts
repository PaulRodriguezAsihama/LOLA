/**
 * Test data configurations for the three E2E scenarios:
 * 1. Happy Path (≥ hard cap)
 * 2. Soft Cap Partial (soft cap ≤ funding < hard cap)
 * 3. Fail Below Soft Cap (funding < soft cap)
 */

// --- Platform Configuration ---
export const PLATFORM_CONFIG = {
  platformId: 'cattle-token-platform-e2e',
  platformName: 'Cattle Token Platform (E2E)',
  defaultTokenProgram: 'token-2022',
  defaultCollateralMint: process.env.USDT_MINT_ADDRESS || 'USDT111111111111111111111111111111111111111',
  governanceAuthority: process.env.GOVERNANCE_WALLET_PUBKEY || 'Gov111111111111111111111111111111111111111',
  operationsAuthority: process.env.OPERATIONS_WALLET_PUBKEY || '1ps111111111111111111111111111111111111111',
  treasuryAuthority: process.env.TREASURY_WALLET_PUBKEY || 'Trs111111111111111111111111111111111111111',
};

// --- Project Configuration ---
export const PROJECT_CONFIG = {
  name: 'Cattle Token Pilot E2E',
  symbol: 'CTPE2E',
  supply: 1_000_000_000, // 1B tokens
  decimals: 9,
  metadata: {
    description: 'E2E test project for US-5.2 pilot validation',
    image: 'https://arweave.net/test-ctp-image',
    website: 'https://cattle-token.io',
  },
};

// --- Campaign Template ---
export const CAMPAIGN_TEMPLATE = {
  templateId: 'equity_campaign_e2e',
  name: 'Equity Campaign (E2E)',
  version: 1,
  type: 'equity',
};

// --- Policy Configuration ---
export const POLICY_CONFIG = {
  policyId: 'default_e2e_policy',
  version: 1,
  softCapBps: 7_500, // 75% = 7500 basis points
  hardCapBps: 10_000, // 100% = 10000 basis points
  failPolicy: 'refund', // refund investors if below soft cap
  accessPolicy: 'public',
  collateralRatioBps: 1_000, // 10% of funding goal
  returnPolicy: 'fixed',
  closurePolicy: 'operations',
};

// --- Campaign Schedule ---
export function getDefaultSchedule(): { startDate: Date; endDate: Date } {
  const now = new Date();
  return {
    startDate: new Date(now.getTime() - 24 * 60 * 60 * 1000), // started yesterday
    endDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // ends in 7 days
  };
}

// --- Scenario-Specific Data ---

export interface ScenarioConfig {
  name: string;
  description: string;
  campaignName: string;
  fundingGoal: number;       // Hard cap
  minFundingGoal: number;    // Soft cap
  investments: Array<{
    investorLabel: string;
    amount: number;
  }>;
  expectedTotalRaised: number;
  expectedFinalState: string;
  expectedReturnType: 'full' | 'partial' | 'refund';
}

/**
 * Happy Path: Funding reaches or exceeds hard cap (1,000,000 USDT)
 * - Investor 1: 600,000 USDT
 * - Investor 2: 300,000 USDT
 * - Investor 3: 100,000 USDT
 * - Total: 1,000,000 USDT (≥ hard cap)
 * - Result: SUCCESS → full settlements
 */
export const HAPPY_PATH_CONFIG: ScenarioConfig = {
  name: 'happy-path',
  description: 'Caso feliz completo: financiamiento alcanza el hard cap',
  campaignName: 'Equity Round 1 - Happy Path',
  fundingGoal: 1_000_000,       // Hard cap: 1M USDT
  minFundingGoal: 750_000,      // Soft cap: 750K USDT (75%)
  investments: [
    { investorLabel: 'investor1', amount: 600_000 },
    { investorLabel: 'investor2', amount: 300_000 },
    { investorLabel: 'investor3', amount: 100_000 },
  ],
  expectedTotalRaised: 1_000_000,
  expectedFinalState: 'success',  // Campaign ends in success (hard cap reached)
  expectedReturnType: 'full',
};

/**
 * Soft Cap Partial: Funding between soft cap and hard cap (800,000 USDT)
 * - Investor 1: 450,000 USDT
 * - Investor 2: 250,000 USDT
 * - Investor 3: 100,000 USDT
 * - Total: 800,000 USDT (soft cap ≤ x < hard cap)
 * - Result: PARTIAL_SUCCESS → proportional returns
 */
export const SOFT_CAP_PARTIAL_CONFIG: ScenarioConfig = {
  name: 'soft-cap-partial',
  description: 'Caso soft cap parcial: financiamiento entre soft cap y hard cap',
  campaignName: 'Equity Round 2 - Soft Cap Partial',
  fundingGoal: 1_000_000,       // Hard cap: 1M USDT
  minFundingGoal: 750_000,      // Soft cap: 750K USDT (75%)
  investments: [
    { investorLabel: 'investor1', amount: 450_000 },
    { investorLabel: 'investor2', amount: 250_000 },
    { investorLabel: 'investor3', amount: 100_000 },
  ],
  expectedTotalRaised: 800_000,  // Between soft cap (750K) and hard cap (1M)
  expectedFinalState: 'partial_success',  // Campaign ends in partial_success (soft cap ≤ funding < hard cap)
  expectedReturnType: 'partial',
};

/**
 * Fail Below Soft Cap: Funding below soft cap (350,000 USDT)
 * - Investor 1: 200,000 USDT
 * - Investor 2: 100,000 USDT
 * - Investor 3: 50,000 USDT
 * - Total: 350,000 USDT (< soft cap)
 * - Result: FAILED → full refunds
 */
export const FAIL_BELOW_SOFT_CAP_CONFIG: ScenarioConfig = {
  name: 'fail-below-soft-cap',
  description: 'Caso fail: financiamiento por debajo del soft cap',
  campaignName: 'Equity Round 3 - Fail Below Soft Cap',
  fundingGoal: 1_000_000,       // Hard cap: 1M USDT
  minFundingGoal: 750_000,      // Soft cap: 750K USDT (75%)
  investments: [
    { investorLabel: 'investor1', amount: 200_000 },
    { investorLabel: 'investor2', amount: 100_000 },
    { investorLabel: 'investor3', amount: 50_000 },
  ],
  expectedTotalRaised: 350_000,  // Below soft cap
  expectedFinalState: 'failed', // Campaign state: failed (below soft cap)
  expectedReturnType: 'refund',
};
