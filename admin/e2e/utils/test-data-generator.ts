/**
 * Utility: generate unique test data for each E2E run.
 * Prevents collisions when running tests multiple times.
 */

import { v4 as uuidv4 } from 'uuid';
import { PROJECT_CONFIG } from '../fixtures/test-data';

/**
 * Generate a unique project name with a timestamp suffix.
 */
export function generateProjectName(): string {
  const suffix = Date.now().toString(36).toUpperCase();
  return `${PROJECT_CONFIG.name}-${suffix}`;
}

/**
 * Generate a unique project symbol with a short random suffix.
 */
export function generateProjectSymbol(): string {
  const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `CTP-${suffix}`;
}

/**
 * Generate a unique campaign name from the base name.
 */
export function generateCampaignName(baseName: string): string {
  const suffix = Date.now().toString(36).slice(-6);
  return `${baseName} [${suffix}]`;
}

/**
 * Generate a deterministic test run ID for traceability.
 */
export function generateTestRunId(): string {
  return `e2e-${Date.now()}-${uuidv4().slice(0, 8)}`;
}

/**
 * Generate a unique platform ID for isolated test runs.
 */
export function generatePlatformId(): string {
  return `cattle-token-platform-${Date.now().toString(36)}`;
}

/**
 * Test run context that stores all IDs created during a scenario.
 */
export interface TestRunContext {
  runId: string;
  platformId: string;
  projectName: string;
  projectSymbol: string;
  projectId?: string;
  projectPda?: string;
  mintPda?: string;
  campaignId?: string;
  campaignPda?: string;
  vaultPda?: string;
  investmentIds: string[];
  collateralDepositId?: string;
  startTime: Date;
}

/**
 * Create a fresh test run context.
 */
export function createTestRunContext(): TestRunContext {
  return {
    runId: generateTestRunId(),
    platformId: generatePlatformId(),
    projectName: generateProjectName(),
    projectSymbol: generateProjectSymbol(),
    investmentIds: [],
    startTime: new Date(),
  };
}
