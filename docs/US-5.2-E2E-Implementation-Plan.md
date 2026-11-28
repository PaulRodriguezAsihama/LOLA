> Documento histórico de la migración. Describe componentes del proyecto anterior y decisiones de esa etapa. Para iniciar el fork actual, consulta el [README](../README.md).

# US-5.2 Implementation Plan: Run Pilot E2E Tests

## Overview
**User Story:** US-5.2 - "As QA I want to run pilot end-to-end tests so full flow integrity is guaranteed."
- **Story Points:** 8
- **Priority:** Urgent
- **Sprint:** 5 (Hardening Release)
- **Dependencies:** US-4.3 (Invest and Claim Returns from UI), US-5.1 (Validate Critical Permissions and Transitions)

## Acceptance Criteria
1. ✅ **Caso feliz completo aprobado** - Happy path complete approved (funding ≥ hard cap)
2. ✅ **Caso soft cap parcial aprobado** - Soft cap partial case approved (soft cap ≤ funding < hard cap)
3. ✅ **Caso fail por debajo de soft cap aprobado** - Fail below soft cap case approved (funding < soft cap)

## Current State Analysis

### Existing Test Infrastructure
| Layer | Framework | Test Files | Status |
|-------|-----------|------------|--------|
| Backend (LoopBack 4) | Mocha (lb-mocha) | 16 unit + 13 acceptance | ✅ Mature |
| Contracts (Foundry/Solidity) | Forge | 6 test files | ✅ Mature |
| Contracts (Anchor/Rust) | Anchor test | TBD | 🔄 In Progress |
| **E2E (Full Stack)** | **None** | **0** | **❌ Missing** |

### Technology Stack
- **Admin Frontend:** Next.js 14 + React 18.3 + MUI 5.16 + Redux Toolkit + ethers.js 6.13.5 + Firebase 11
- **Backend:** LoopBack 4 + TypeScript + PostgreSQL + ethers.js 6.13.4 + Alchemy SDK v6
- **Contracts (Target):** Anchor + Rust (Solana) - single program "cattle_platform"
- **Target Network:** Solana Devnet (for E2E testing)

## Implementation Strategy

### 1. E2E Framework Selection: Playwright
**Rationale:**
- Native support for Next.js (admin frontend)
- Excellent API testing capabilities (backend REST API)
- Can interact with Solana wallet adapters via `@solana/web3.js` in Node.js context
- Built-in parallel execution, retries, and trace viewer
- CI/CD friendly with Docker support
- Better than Cypress for multi-tab/wallet interactions

### 2. Test Architecture

```
e2e/
├── fixtures/
│   ├── test-wallets.json          # Pre-funded devnet wallets
│   ├── test-data.json             # Project, campaign, investment data
│   └── solana-devnet-config.json  # RPC endpoints, program IDs
├── pages/                          # Page Object Models (Admin UI)
│   ├── LoginPage.ts
│   ├── ProjectListPage.ts
│   ├── ProjectDetailPage.ts
│   ├── CampaignListPage.ts
│   ├── CampaignDetailPage.ts
│   ├── InvestorDashboardPage.ts
│   └── WalletConnectionPage.ts
├── api/                            # Backend API clients
│   ├── auth.api.ts
│   ├── project.api.ts
│   ├── campaign.api.ts
│   ├── investment.api.ts
│   └── indexer.api.ts
├── solana/                         # Solana interaction helpers
│   ├── wallet-helper.ts
│   ├── pda-helper.ts
│   ├── transaction-helper.ts
│   └── program-client.ts
├── scenarios/                      # Test scenarios
│   ├── happy-path.spec.ts
│   ├── soft-cap-partial.spec.ts
│   └── fail-below-soft-cap.spec.ts
├── utils/
│   ├── test-data-generator.ts
│   ├── wait-helpers.ts
│   └── db-helpers.ts
├── playwright.config.ts
└── global-setup.ts / global-teardown.ts
```

### 3. Test Data Strategy

#### Pre-funded Test Wallets (Devnet)
| Role | Wallet Address | SOL Balance | USDT Balance |
|------|---------------|-------------|--------------|
| Platform Admin | `admin_wallet` | 10 SOL | 1,000,000 USDT |
| Project Owner | `owner_wallet` | 5 SOL | 500,000 USDT |
| Treasury | `treasury_wallet` | 5 SOL | 10,000,000 USDT |
| Investor 1 (Whale) | `investor1_wallet` | 3 SOL | 5,000,000 USDT |
| Investor 2 (Retail) | `investor2_wallet` | 2 SOL | 1,000,000 USDT |
| Investor 3 (Small) | `investor3_wallet` | 1 SOL | 100,000 USDT |

#### Campaign Configurations per Scenario

| Parameter | Happy Path | Soft Cap Partial | Fail Below Soft Cap |
|-----------|------------|------------------|---------------------|
| Soft Cap | 750,000 USDT | 750,000 USDT | 750,000 USDT |
| Hard Cap | 1,000,000 USDT | 1,000,000 USDT | 1,000,000 USDT |
| Target Raise | 1,000,000 USDT | 1,000,000 USDT | 1,000,000 USDT |
| Investor 1 | 600,000 USDT | 400,000 USDT | 200,000 USDT |
| Investor 2 | 300,000 USDT | 200,000 USDT | 100,000 USDT |
| Investor 3 | 100,000 USDT | 100,000 USDT | 50,000 USDT |
| **Total Raised** | **1,000,000 USDT** | **700,000 USDT** | **350,000 USDT** |
| **Result** | ✅ Success (≥ hard cap) | ⚠️ Partial (soft cap ≤ x < hard cap) | ❌ Fail (< soft cap) |

### 4. Complete Flow to Test (Per Scenario)

```
1. SETUP
   ├── Connect admin wallet (Platform Admin)
   ├── Initialize Platform Registry (if not done)
   ├── Create/Verify Policy Registry
   └── Register Campaign Template

2. PROJECT CREATION (Operations)
   ├── Create Project "Cattle Token Pilot"
   ├── Configure Project Mint (SPL Token-2022)
   └── Verify Project PDA on-chain

3. CAMPAIGN CREATION (Operations)
   ├── Create Campaign "Equity Round 1"
   ├── Link to Project
   ├── Set Schedule (start/end dates)
   ├── Configure Soft/Hard Cap per scenario
   └── Campaign state: DRAFT

4. COLLATERAL DEPOSIT (Treasury)
   ├── Deposit collateral to Campaign Vault
   ├── Verify vault balance on-chain
   └── Campaign state: COLLATERAL_DEPOSITED

5. CAMPAIGN ACTIVATION (Operations)
   ├── Activate Campaign
   ├── Verify state: ACTIVE
   └── Verify schedule windows open

6. INVESTMENT PHASE (Investors)
   ├── Investor 1 invests (per scenario amount)
   ├── Investor 2 invests (per scenario amount)
   ├── Investor 3 invests (per scenario amount)
   ├── Verify investor positions created
   ├── Verify campaign stats update
   └── Campaign state: ACTIVE (funding)

7. CAMPAIGN CLOSURE (Operations/Time-based)
   ├── Wait for end date OR manual close
   ├── Close Campaign
   ├── Verify final stats recorded
   └── Campaign state: CLOSED

8. SETTLEMENT (Operations/Treasury)
   ├── Settle Campaign (distribute/return funds)
   ├── Verify vault distributions
   ├── Verify investor claims available
   └── Campaign state: SETTLED

9. CLAIM RETURNS (Investors)
   ├── Investor 1 claims returns
   ├── Investor 2 claims returns
   ├── Investor 3 claims returns
   ├── Verify token transfers
   └── Campaign state: COMPLETED

10. VERIFICATION (All Scenarios)
    ├── Backend DB state matches on-chain
    ├── Indexer synced all events
    ├── Frontend displays correct states
    └── Audit trail complete
```

## Implementation Tasks

### Task 1: Set Up Playwright E2E Framework (2 pts)
- [ ] Install Playwright with TypeScript
- [ ] Configure `playwright.config.ts` for multi-project (admin, api, solana)
- [ ] Set up global setup/teardown for devnet connection
- [ ] Configure test wallets and devnet RPC
- [ ] Add test scripts to `package.json` (admin, backend, contracts)

### Task 2: Create Page Object Models for Admin UI (2 pts)
- [ ] LoginPage - wallet connection, role selection
- [ ] ProjectListPage - create, list, filter projects
- [ ] ProjectDetailPage - view project, mint info
- [ ] CampaignListPage - create, list campaigns per project
- [ ] CampaignDetailPage - activate, deposit collateral, close, settle
- [ ] InvestorDashboardPage - invest, view position, claim returns
- [ ] WalletConnectionPage - Phantom/Solflare connection handling

### Task 3: Create Backend API Clients (1 pt)
- [ ] Auth API - login, role-based tokens
- [ ] Project API - CRUD, mint operations
- [ ] Campaign API - CRUD, activate, close, settle
- [ ] Investment API - invest, get position, claim
- [ ] Indexer API - sync status, event queries

### Task 4: Create Solana Interaction Helpers (1 pt)
- [ ] Wallet helper - keypair management, signing
- [ ] PDA helper - deterministic derivation (matching backend)
- [ ] Transaction helper - send, confirm, retry logic
- [ ] Program client - Anchor program interaction

### Task 5: Implement Happy Path E2E Test (2 pts)
- [ ] Full flow with funding ≥ hard cap (1,000,000 USDT)
- [ ] All 10 steps execute successfully
- [ ] Assertions at each step (UI, API, on-chain, DB)
- [ ] Final state: COMPLETED, all investors claimed

### Task 6: Implement Soft Cap Partial E2E Test (2 pts)
- [ ] Flow with funding between soft cap and hard cap (700,000 USDT)
- [ ] Campaign settles as PARTIAL_SUCCESS
- [ ] Proportional distribution logic verified
- [ ] Investors claim proportional returns

### Task 7: Implement Fail Below Soft Cap E2E Test (2 pts)
- [ ] Flow with funding < soft cap (350,000 USDT)
- [ ] Campaign settles as FAILED
- [ ] Refund logic verified (full refund to investors)
- [ ] Collateral returned to treasury
- [ ] Campaign state: REFUNDED

### Task 8: CI/CD Integration (1 pt)
- [ ] GitHub Actions workflow for E2E tests
- [ ] Devnet RPC configuration in secrets
- [ ] Test wallet keypairs in secrets
- [ ] Artifact upload (traces, screenshots, videos)
- [ ] Run on PR to main, scheduled nightly

## Test Execution Strategy

### Local Development
```bash
# Install dependencies
cd admin && npm install -D @playwright/test
npx playwright install

# Run specific scenario
npx playwright test e2e/scenarios/happy-path.spec.ts

# Run all scenarios
npx playwright test e2e/scenarios/

# With UI mode
npx playwright test --ui
```

### CI/CD Pipeline
```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on:
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 2 * * *'  # Nightly

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - name: Install dependencies
        run: cd admin && npm ci
      - name: Install Playwright
        run: cd admin && npx playwright install --with-deps
      - name: Run E2E tests
        env:
          SOLANA_DEVNET_RPC: ${{ secrets.SOLANA_DEVNET_RPC }}
          ADMIN_WALLET_KEYPAIR: ${{ secrets.ADMIN_WALLET_KEYPAIR }}
          TREASURY_WALLET_KEYPAIR: ${{ secrets.TREASURY_WALLET_KEYPAIR }}
          INVESTOR1_WALLET_KEYPAIR: ${{ secrets.INVESTOR1_WALLET_KEYPAIR }}
          INVESTOR2_WALLET_KEYPAIR: ${{ secrets.INVESTOR2_WALLET_KEYPAIR }}
          INVESTOR3_WALLET_KEYPAIR: ${{ secrets.INVESTOR3_WALLET_KEYPAIR }}
        run: cd admin && npm run test:e2e
      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-results
          path: admin/test-results/
```

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Devnet instability | High | Use multiple RPC endpoints, retry logic |
| Wallet connection flakiness | Medium | Explicit waits, wallet adapter mocking option |
| Test data pollution | High | Unique seeds per test run, cleanup in teardown |
| Time-dependent campaigns | Medium | Mock time in backend, or use short durations |
| Anchor program not deployed | Blocker | Deploy to devnet as part of global-setup |
| Backend/indexer sync lag | Medium | Poll with timeout, verify eventual consistency |

## Definition of Done

- [ ] All three scenarios implemented and passing locally
- [ ] Tests run in CI/CD on every PR to main
- [ ] Test execution time < 15 minutes per scenario
- [ ] Flakiness rate < 5% (retry logic handles transient failures)
- [ ] Test report includes: UI screenshots, API responses, on-chain tx signatures, DB state
- [ ] Documentation updated with test run instructions
- [ ] Runbook created for manual execution if needed

## Dependencies & Prerequisites

| Dependency | Status | Notes |
|------------|--------|-------|
| US-4.3 (Invest/Claim UI) | Required | Frontend flows must work |
| US-5.1 (Permissions) | Required | Security tests must pass |
| Anchor program on devnet | Required | Program ID needed for tests |
| Backend API on devnet | Required | API endpoints for orchestration |
| Admin frontend on devnet | Required | UI for operations |
| Pre-funded test wallets | Required | Devnet SOL and USDT |
| USDT mint on devnet | Required | Use existing or deploy test mint |

## Estimated Effort: 8 Story Points (matches US-5.2 estimate)

| Task | Points |
|------|--------|
| Framework Setup | 2 |
| Page Objects & API Clients | 3 |
| Solana Helpers | 1 |
| Happy Path Test | 2 |
| Soft Cap Partial Test | 2 |
| Fail Below Soft Cap Test | 2 |
| CI/CD Integration | 1 |
| **Total** | **13** |

*Note: 13 points for implementation, but US-5.2 is estimated at 8 points. The difference accounts for reusable infrastructure (framework, page objects, helpers) that benefits future E2E testing beyond this sprint.*

## Next Steps

1. **Immediate:** Create Playwright config and project structure in `admin/e2e/`
2. **Day 1-2:** Implement page objects, API clients, Solana helpers
3. **Day 3-4:** Implement Happy Path test
4. **Day 5-6:** Implement Soft Cap Partial and Fail Below Soft Cap tests
5. **Day 7:** CI/CD integration and validation
6. **Day 8:** Documentation and handoff