/**
 * Page Object Model for the Campaign Detail page in the Admin UI.
 * Used for activating, depositing collateral, closing, and settling campaigns.
 */

import { Page } from '@playwright/test';

export class CampaignDetailPage {
  constructor(private page: Page) {}

  /**
   * Navigate to a specific campaign by ID.
   */
  async goto(campaignId: string): Promise<void> {
    await this.page.goto(`/dashboards/solana-campaigns/${campaignId}`);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the current campaign state displayed on the page.
   */
  async getState(): Promise<string> {
    const stateBadge = this.page.locator(
      '[data-testid="campaign-state-badge"], .MuiChip-root:has-text("draft"), .MuiChip-root:has-text("active"), .MuiChip-root:has-text("funded"), .MuiChip-root:has-text("closed")'
    ).first();
    return (await stateBadge.textContent()) || '';
  }

  /**
   * Click the "Activate Campaign" button.
   */
  async clickActivate(): Promise<void> {
    const button = this.page.locator(
      'button:has-text("Activate"), button:has-text("Activate Campaign")'
    ).first();
    await button.waitFor({ state: 'visible' });
    await button.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the "Deposit Collateral" button and fill the form.
   */
  async depositCollateral(amount: string): Promise<void> {
    const depositButton = this.page.locator(
      'button:has-text("Deposit"), button:has-text("Deposit Collateral")'
    ).first();
    await depositButton.waitFor({ state: 'visible' });
    await depositButton.click();

    // Fill amount in dialog
    const amountInput = this.page.locator(
      'input[type="number"], input[name="amount"], [data-testid="collateral-amount-input"]'
    ).first();
    await amountInput.waitFor({ state: 'visible' });
    await amountInput.fill(amount);

    // Confirm deposit
    const confirmButton = this.page.locator(
      'button:has-text("Confirm"), button:has-text("Submit"), button:has-text("Deposit")'
    ).last();
    await confirmButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the "Close Campaign" button (after funding deadline).
   */
  async clickClose(): Promise<void> {
    const closeButton = this.page.locator(
      'button:has-text("Close"), button:has-text("Close Campaign")'
    ).first();
    await closeButton.waitFor({ state: 'visible' });
    await closeButton.click();

    // Confirm in dialog
    const confirmButton = this.page.locator(
      'button:has-text("Confirm"), button:has-text("Yes"), .MuiDialog-root button:has-text("Close")'
    ).last();
    if (await confirmButton.isVisible()) {
      await confirmButton.click();
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the "Settle Campaign" button to process returns/refunds.
   */
  async clickSettle(): Promise<void> {
    const settleButton = this.page.locator(
      'button:has-text("Settle"), button:has-text("Settle Campaign")'
    ).first();
    await settleButton.waitFor({ state: 'visible' });
    await settleButton.click();

    const confirmButton = this.page.locator(
      'button:has-text("Confirm"), button:has-text("Yes")'
    ).last();
    if (await confirmButton.isVisible()) {
      await confirmButton.click();
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the total amount raised displayed.
   */
  async getAmountRaised(): Promise<string> {
    const element = this.page.locator(
      '[data-testid="amount-raised"], [data-testid="total-raised"], .campaign-stats .amount'
    ).first();
    return (await element.textContent()) || '0';
  }

  /**
   * Get the campaign progress (percentage).
   */
  async getProgress(): Promise<string> {
    const element = this.page.locator(
      '[data-testid="campaign-progress"], .MuiLinearProgress-root, .progress-bar'
    ).first();
    return (await element.getAttribute('aria-valuenow')) || '0';
  }

  /**
   * Get the list of investors for this campaign.
   */
  async getInvestors(): Promise<string[]> {
    const investorElements = this.page.locator(
      '[data-testid="investor-address"], .investor-row td:first-child'
    );
    const count = await investorElements.count();
    const investors: string[] = [];
    for (let i = 0; i < count; i++) {
      investors.push(await investorElements.nth(i).textContent() || '');
    }
    return investors;
  }
}
