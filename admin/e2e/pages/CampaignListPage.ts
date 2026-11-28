/**
 * Page Object Model for the Solana Campaign dashboard in the Admin UI.
 * This is the main dashboard for viewing and managing Solana campaigns.
 */

import { Page } from '@playwright/test';

export class CampaignListPage {
  constructor(private page: Page) {}

  /**
   * Navigate to the campaign list page.
   */
  async goto(): Promise<void> {
    await this.page.goto('/dashboards/solana-campaigns');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Wait for the campaign list to load.
   */
  async waitForList(): Promise<void> {
    await this.page.waitForSelector('table, [data-testid="campaign-list"], .MuiTable-root', {
      timeout: 15_000,
    });
  }

  /**
   * Click the "Create Campaign" button to open the creation form.
   */
  async clickCreateCampaign(): Promise<void> {
    const button = this.page.locator(
      'button:has-text("Create Campaign"), button:has-text("New Campaign"), a:has-text("Create Campaign")'
    ).first();
    await button.waitFor({ state: 'visible' });
    await button.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Check if a campaign with the given name appears in the list.
   */
  async isCampaignVisible(campaignName: string): Promise<boolean> {
    return this.page.locator(`text="${campaignName}"`).first().isVisible();
  }

  /**
   * Get the state label for a specific campaign.
   */
  async getCampaignState(campaignName: string): Promise<string> {
    const row = this.page.locator(`tr:has-text("${campaignName}")`).first();
    const stateCell = row.locator('td:last-child, td:nth-last-child(2), [data-testid="campaign-state"]');
    return (await stateCell.textContent()) || '';
  }

  /**
   * Click on a campaign name to navigate to its detail page.
   */
  async clickCampaign(campaignName: string): Promise<void> {
    const link = this.page.locator(`a:has-text("${campaignName}"), button:has-text("${campaignName}")`).first();
    await link.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the total number of campaigns displayed.
   */
  async getCampaignCount(): Promise<number> {
    return this.page.locator('table tbody tr').count();
  }
}
