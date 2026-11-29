import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import { existsSync, readFileSync } from 'fs';

// e2e/.env is optional: locally it holds the test config; in CI the same
// variables come from the workflow environment and secrets.
const envFile = path.resolve(__dirname, '.env');
const envContent = existsSync(envFile) ? readFileSync(envFile, 'utf-8') : '';
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx > 0) {
    const key = trimmed.substring(0, eqIdx).trim();
    const val = trimmed.substring(eqIdx + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

/**
 * E2E Test Configuration for CattleToken Solana Platform
 *
 * Covers:
 * - Admin Frontend (Next.js on port 3000)
 * - Backend API (LoopBack 4 on port 5011)
 * - Solana Devnet (via @solana/web3.js + Anchor)
 * - PostgreSQL (for DB-level assertions)
 *
 * @see docs/US-5.2-E2E-Implementation-Plan.md
 */
export default defineConfig({
  testDir: './scenarios',
  fullyParallel: false, // Tests share state (devnet, wallets)
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 1, // Sequential to avoid devnet collisions
  reporter: [
    ['html', { outputFolder: 'test-results/report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['list'],
  ],
  timeout: 300_000, // 5 min per test (Solana devnet can be slow)
  expect: {
    timeout: 30_000,
  },
  use: {
    baseURL: process.env.ADMIN_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    {
      name: 'happy-path',
      testMatch: 'happy-path.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: 'soft-cap-partial',
      testMatch: 'soft-cap-partial.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: 'fail-below-soft-cap',
      testMatch: 'fail-below-soft-cap.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: 'schedule-payment',
      testMatch: 'schedule-payment.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },
  ],

  globalSetup: require.resolve('./global-setup'),
  globalTeardown: require.resolve('./global-teardown'),
});
