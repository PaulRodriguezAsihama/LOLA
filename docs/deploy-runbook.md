# Deploy Runbook — CattleToken (Solana)

> **Purpose**: Repeatable deployment and E2E validation for CattleToken's Solana migration.
> **Target Audience**: Operations team deploying campaign 2+.
> **Last Verified**: 2026-07-11 (E2E US-5.2, 15/15 passing)

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Environment Setup](#2-environment-setup)
3. [Docker Build & Deploy](#3-docker-build--deploy)
4. [E2E Test Execution](#4-e2e-test-execution)
5. [Troubleshooting](#5-troubleshooting)
6. [Campaign Launch Checklist](#6-campaign-launch-checklist)

---

## 1. Prerequisites

### 1.1 Required Software

| Tool | Version | Notes |
|------|---------|-------|
| Docker Desktop | ≥ 24.0 | With WSL2 backend on Windows |
| Docker Compose | ≥ 2.24 | Bundled with Docker Desktop |
| Node.js | 20.x (Alpine) | **Never use Node.js v25** — `buffer-equal-constant-time` crashes |
| pnpm | ≥ 8.0 | For admin frontend dependencies |
| Git | ≥ 2.40 | For version control |
| Solana CLI | ≥ 3.1.0 | Only if deploying contracts |

### 1.2 Critical Constraint — Node.js v25 Incompatibility

```
# ❌ This CRASHES on Node.js v25:
backend/node_modules/buffer-equal-constant-time/index.js:10
  SlowBuffer.prototype.equal = ...
  ^
TypeError: Cannot set property equal of #<Object> which has only a getter

# ✅ Use Docker (Node 20 Alpine) for everything:
docker compose build backend
docker compose up -d backend
```

### 1.3 Network Access

- Solana Devnet RPC: `https://api.devnet.solana.com`
- Solana Mainnet RPC: `https://api.mainnet-beta.solana.com`
- Admin Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5011`
- PostgreSQL: `localhost:5432`

---

## 2. Environment Setup

### 2.1 File Inventory

| File | Tracked? | Contents |
|------|----------|----------|
| `backend/.env.docker` | ✅ Git-tracked | DB vars, Solana runtime (no secrets), JWT, Mailpit y almacenamiento local |
| `backend/.env.docker.secrets` | ❌ Gitignored | `SOLANA_AUTHORITY_SECRET_KEY` |
| `admin/.env.local` | ❌ Gitignored | Firebase, NextAuth config |
| `admin/e2e/.env` | ❌ Gitignored | Test wallet keys, RPC endpoints |

### 2.2 First-Time Setup

```bash
# 1. Clone and enter
git clone <repo-url> CattleToken
cd CattleToken

# 2. Create secrets file (copy from secure store)
# backend/.env.docker.secrets must contain:
# SOLANA_AUTHORITY_SECRET_KEY=<base58-private-key>

# 3. Create admin env files
cp admin/.env.example admin/.env.local  # if exists, else create manually

# 4. Create E2E env file
# admin/e2e/.env — see E2E Test Execution section below
```

### 2.3 Environment Variables Reference

| Variable | Where | Purpose |
|----------|-------|---------|
| `SOLANA_AUTHORITY_SECRET_KEY` | `.env.docker.secrets` | On-chain authority wallet (base58) |
| `SOLANA_RPC_URL` | `.env.docker` | Solana RPC endpoint |
| `SOLANA_PROGRAM_ID` | `.env.docker` | Deployed program ID |
| `SOLANA_NETWORK` | `.env.docker` | `devnet` or `mainnet-beta` |
| `SOLANA_USDT_MINT` | `.env.docker` | USDT mint address |
| `DB_*` | `.env.docker` | PostgreSQL connection |
| `JWT_SECRET` | `.env.docker` | JWT signing secret |

---

## 3. Docker Build & Deploy

### 3.1 Build

```bash
# From repo root
docker compose build backend

# Expected output:
# [+] Building 45.5s (20/20) FINISHED
# cattletoken-backend  Built
```

**Cache notes**: 
- First build: ~255s (downloads deps)
- Rebuilds with cache: ~45s
- If deps change (package.json), cache invalidates at `pnpm install` stage

### 3.2 Start Stack

```bash
# Start all services
docker compose up -d

# Verify health
docker compose ps --format "table {{.Name}}\t{{.Status}}"

# Expected:
# NAME                   STATUS
# cattletoken-backend    Up <x> minutes
# cattletoken-postgres   Up <x> (healthy)
```

### 3.3 Verify Backend Health

```bash
# Check API response
curl -s http://localhost:5011/ | head -5

# Check Solana connectivity (via backend logs)
docker compose logs --tail=20 backend

# Expected: no errors, SolanaAnchorClientService initialized
```

### 3.4 Redeploy After Changes

```bash
# After code changes:
docker compose build backend
docker compose up -d backend
```

---

## 4. E2E Test Execution

### 4.1 E2E Environment File

Create `admin/e2e/.env`:

```bash
# === Solana ===
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_PROGRAM_ID=EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd
SOLANA_NETWORK=devnet
SOLANA_USDT_MINT=2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA

# === Wallets (all same authority for testing) ===
TEST_GOVERNANCE_SECRET=ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S
TEST_OPERATIONS_SECRET=ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S
TEST_TREASURY_SECRET=ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S
TEST_INVESTOR1_SECRET=ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S
TEST_INVESTOR2_SECRET=ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S
TEST_INVESTOR3_SECRET=ZP6CuzMyTRgsTBZDEFuaH32vDVkWrYiDbZ6f4UwDXNNccFWUptSA7nh8V6cP2B8un4LWbwi7dRmzPgjBdChP18S

# === Test params ===
TEST_HAPPY_PATH_HARD_CAP=1000000
TEST_SOFT_CAP_PARTIAL_SOFT_CAP=750000
TEST_SOFT_CAP_PARTIAL_HARD_CAP=1000000
TEST_FAIL_SOFT_CAP=750000
TEST_FAIL_HARD_CAP=1000000
```

### 4.2 Run Tests

```powershell
# PowerShell (Windows) — Load env vars and run
cd F:\Projects\CattleToken\admin
Get-Content e2e/.env | Where-Object {$_ -match '^[A-Z_0-9]+\='} | ForEach-Object {
  $parts = $_ -split '=', 2
  Set-Item -Path "env:$($parts[0].Trim())" -Value $parts[1].Trim()
}
$env:ANCHOR_PROGRAM_ID = 'EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd'
npx playwright test --config=e2e/playwright.config.ts
```

```bash
# Linux/Mac — Load env vars and run
cd admin
export $(grep -v '^#' e2e/.env | xargs)
export ANCHOR_PROGRAM_ID=EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd
npx playwright test --config=e2e/playwright.config.ts
```

### 4.3 Expected Results

| Scenario | Tests | Expected State | Key Verification |
|----------|-------|----------------|------------------|
| Happy Path | 5 | `success` | All investors claim returns |
| Soft Cap Partial | 5 | `partial_success` | Proportional distribution |
| Fail Below Soft Cap | 5 | `failed` | All investments refunded |

**Total**: 15 tests, ~12 seconds, 1 worker, 1 retry.

### 4.4 Test Architecture

```
admin/e2e/
├── playwright.config.ts          # Playwright config (1 worker, 1 retry)
├── global-setup.ts               # Auth, Solana connection, template registration
├── global-teardown.ts            # Cleanup
├── api/
│   └── campaign.api.ts           # Backend API client + Solana RPC calls
├── fixtures/
│   ├── test-wallets.ts           # Wallet keypairs from env vars
│   └── test-data.ts              # Campaign configurations
├── scenarios/
│   ├── happy-path.spec.ts        # 5 tests — full success flow
│   ├── soft-cap-partial.spec.ts  # 5 tests — partial success flow
│   └── fail-below-soft-cap.spec.ts # 5 tests — failure + refund flow
└── utils/
    └── ...                        # Helpers
```

---

## 5. Troubleshooting

### 5.1 Common Errors

| Error | Likely Cause | Fix |
|-------|-------------|-----|
| `Cannot set property equal of #<Object>` | Node.js v25 | Use Docker (Node 20) |
| `Max seed length exceeded` | PDA seed > 32 bytes | Fixed in code (solana-pda.service.ts) |
| `Campaign state 'funded' not found` | Wrong enum value | Use: `success`, `partial_success`, `failed` |
| `Template registration: 500` | Already registered or IDL issue | Non-blocking, test works without it |
| `Claim endpoint: 500` | Status is `refunded` | Falls back to DB verification |
| `wallet has low balance (1.8 SOL)` | Insufficient devnet SOL | `solana airdrop 2 <pubkey> --url devnet` |

### 5.2 Rebuilding After Changes

```powershell
# Full rebuild (no cache)
docker compose build --no-cache backend

# Quick rebuild (cached)
docker compose build backend
docker compose up -d backend

# Check logs
docker compose logs --tail=50 backend
```

### 5.3 E2E Debugging

```powershell
# Run with Playwright debugging
$env:PWDEBUG = 1
npx playwright test --config=e2e/playwright.config.ts

# View HTML report
npx playwright show-report e2e\test-results\report

# Run single scenario
npx playwright test e2e/scenarios/happy-path.spec.ts --config=e2e/playwright.config.ts
```

### 5.4 Database Access

```bash
# Connect to PostgreSQL
docker compose exec postgres psql -U cattle_killer -d cattle_killer

# Check campaign state
SELECT id, state FROM "Campaigns" ORDER BY id DESC LIMIT 5;

# Check investments
SELECT id, status, amount FROM "Investments" ORDER BY id DESC LIMIT 10;
```

---

## 6. Campaign Launch Checklist

Use this checklist for each new campaign deployment.

### Phase 1: Pre-Flight

- [ ] Docker stack is running (`docker compose ps`)
- [ ] Backend is healthy (`curl http://localhost:5011/`)
- [ ] PostgreSQL is healthy (`docker compose logs postgres | grep "database system is ready"`)
- [ ] Admin UI accessible (`http://localhost:3000`)
- [ ] Solana devnet RPC reachable (check backend logs)
- [ ] Authority wallet has sufficient SOL (≥ 3 SOL)

### Phase 2: E2E Validation

- [ ] Run full E2E suite: `npx playwright test --config=e2e/playwright.config.ts`
- [ ] Happy Path scenario passes (≥ hard cap)
- [ ] Soft Cap Partial scenario passes (soft ≤ raised < hard)
- [ ] Fail Below Soft Cap scenario passes (raised < soft)

### Phase 3: Campaign Configuration

- [ ] Campaign template registered (or verified as already registered)
- [ ] Campaign parameters reviewed (caps, dates, return rate)
- [ ] Collateral wallet has sufficient USDT
- [ ] Investor wallets funded with SOL for gas

### Phase 4: Go Live

- [ ] Create project via admin UI
- [ ] Create campaign linked to project
- [ ] Deposit collateral
- [ ] Activate campaign
- [ ] Monitor first investments
- [ ] Verify state transitions in DB

### Phase 5: Post-Launch

- [ ] Monitor on-chain state consistency (DB mirror)
- [ ] Verify transaction audit trail
- [ ] Track claim/refund operations
- [ ] Archive runbook with actual values

---

## Appendix A: Architecture Diagram

```mermaid
flowchart LR
    Admin[Admin UI:3000] -->|REST API| Backend[Backend:5011]
    Backend -->|Anchor SDK| Solana[Solana Devnet]
    Backend -->|TypeORM| PG[(PostgreSQL)]
    
    E2E[Playwright Tests] --> Admin
    E2E --> Backend
    E2E -->|@solana/web3.js| Solana
    E2E -->|Direct query| PG
```

## Appendix B: Wallet Roles

| Role | Purpose | Min SOL |
|------|---------|---------|
| Platform Governance | Policy management | ≥ 10 |
| Platform Operations | Campaign creation | ≥ 5 |
| Platform Treasury | Collateral management | ≥ 5 |
| Investors (×3) | Investment + claims | ≥ 2 each |

> **Note**: E2E tests currently use a single authority key for all roles (test simplification).
