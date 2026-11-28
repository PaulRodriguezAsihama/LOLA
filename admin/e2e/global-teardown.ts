/**
 * Global teardown for E2E tests.
 * Runs ONCE after all test scenarios complete.
 *
 * Responsibilities:
 * - Clean up test data (projects, campaigns, investments)
 * - Close database connections if open
 * - Log summary of test execution
 */

async function globalTeardown() {
  console.log('=== E2E Global Teardown ===');
  console.log(`Date: ${new Date().toISOString()}`);

  // Note: Test data cleanup is handled per-scenario in afterEach hooks.
  // This global teardown handles cross-cutting concerns.

  // Log completion
  console.log('=== E2E Global Teardown Complete ===');
}

export default globalTeardown;
