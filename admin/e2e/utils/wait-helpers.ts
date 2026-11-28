/**
 * Utilities for waiting on asynchronous operations in E2E tests,
 * including Solana transaction confirmation and indexer sync.
 */

/**
 * Wait for a condition to be true, with polling.
 *
 * @param conditionFn - Function that returns boolean or Promise<boolean>
 * @param options - { timeout, interval, label }
 * @returns Promise that resolves when condition is true, rejects on timeout
 */
export async function waitForCondition(
  conditionFn: () => boolean | Promise<boolean>,
  options: {
    timeout?: number;
    interval?: number;
    label?: string;
  } = {}
): Promise<void> {
  const { timeout = 30_000, interval = 1_000, label = 'condition' } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const result = await conditionFn();
    if (result) return;
    await sleep(interval);
  }

  throw new Error(`Timeout waiting for: ${label} (${timeout}ms)`);
}

/**
 * Sleep for a specified duration.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Wait for the backend indexer to sync after an on-chain operation.
 * Polls the indexer status endpoint until caught up.
 */
export async function waitForIndexerSync(
  checkSynced: () => Promise<boolean>,
  timeout: number = 60_000
): Promise<void> {
  return waitForCondition(checkSynced, {
    timeout,
    interval: 2_000,
    label: 'indexer sync',
  });
}

/**
 * Wait for a campaign state transition in the backend DB.
 */
export async function waitForCampaignState(
  getState: () => Promise<string>,
  expectedState: string,
  timeout: number = 30_000
): Promise<void> {
  return waitForCondition(
    async () => {
      const state = await getState();
      return state === expectedState;
    },
    { timeout, interval: 2_000, label: `campaign state = ${expectedState}` }
  );
}

/**
 * Wait for an investment status change.
 */
export async function waitForInvestmentStatus(
  getStatus: () => Promise<string>,
  expectedStatus: string,
  timeout: number = 30_000
): Promise<void> {
  return waitForCondition(
    async () => {
      const status = await getStatus();
      return status === expectedStatus;
    },
    { timeout, interval: 2_000, label: `investment status = ${expectedStatus}` }
  );
}
