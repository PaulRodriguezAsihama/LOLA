/**
 * Page Object Model for the Investor Dashboard in the Admin UI.
 * Used for viewing positions and claiming returns.
 */

import { Page } from '@playwright/test';

export class InvestorDashboardPage {
  constructor(private page: Page) {}

  /**
   * Navigate to the investor dashboard.
   */
  async goto(): Promise<void> {
    await this.page.goto('/dashboards/investor');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the current SOL balance displayed.
   */
  async getSolBalance(): Promise<string> {
    const element = this.page.locator(
      '[data-testid="sol-balance"], .wallet-balance:has-text("SOL")'
    ).first();
    return (await element.textContent()) || '0';
  }

  /**
   * Get the current USDT balance displayed.
   */
  async getUsdtBalance(): Promise<string> {
    const element = this.page.locator(
      '[data-testid="usdt-balance"], .wallet-balance:has-text("USDT")'
    ).first();
    return (await element.textContent()) || '0';
  }

  /**
   * Get the list of active investments/positions.
   */
  async getInvestmentPositions(): Promise<Array<{ campaign: string; amount: string; status: string }>> {
    const rows = this.page.locator('[data-testid="investment-row"], .investment-table tbody tr');
    const count = await rows.count();
    const positions: Array<{ campaign: string; amount: string; status: string }> = [];

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      positions.push({
        campaign: await row.locator('td:nth-child(1)').textContent() || '',
        amount: await row.locator('td:nth-child(2)').textContent() || '',
        status: await row.locator('td:nth-child(3)').textContent() || '',
      });
    }

    return positions;
  }

  /**
   * Click the "Claim Returns" button for a specific campaign.
   */
  async claimReturn(campaignName: string): Promise<void> {
    const row = this.page.locator(`tr:has-text("${campaignName}")`).first();
    const claimButton = row.locator('button:has-text("Claim"), button:has-text("Claim Return")');
    await claimButton.waitFor({ state: 'visible' });
    await claimButton.click();

    // Confirm claim dialog
    const confirmButton = this.page.locator(
      'button:has-text("Confirm"), button:has-text("Claim")'
    ).last();
    if (await confirmButton.isVisible()) {
      await confirmButton.click();
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Check if a specific investment status is displayed.
   */
  async hasInvestmentStatus(campaignName: string, status: string): Promise<boolean> {
    const statusElement = this.page.locator(
      `tr:has-text("${campaignName}") [data-testid="investment-status"], tr:has-text("${campaignName}") td:last-child`
    ).first();
    const text = (await statusElement.textContent()) || '';
    return text.toLowerCase().includes(status.toLowerCase());
  }
}
