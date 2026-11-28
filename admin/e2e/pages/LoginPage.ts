/**
 * Page Object Model for the Login page of the Admin UI.
 */

import { Page } from '@playwright/test';

export class LoginPage {
  constructor(private page: Page) {}

  /**
   * Navigate to the login page.
   */
  async goto(): Promise<void> {
    await this.page.goto('/login');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Login with email and password.
   */
  async login(email: string, password: string): Promise<void> {
    // Fill in email
    const emailInput = this.page.locator('input[type="email"], input[name="email"], input[placeholder*="email" i]').first();
    await emailInput.waitFor({ state: 'visible', timeout: 10_000 });
    await emailInput.fill(email);

    // Fill in password
    const passwordInput = this.page.locator('input[type="password"], input[name="password"]').first();
    await passwordInput.waitFor({ state: 'visible' });
    await passwordInput.fill(password);

    // Click submit
    const submitButton = this.page.locator('button[type="submit"], button:has-text("Sign In"), button:has-text("Login")').first();
    await submitButton.click();

    // Wait for navigation to dashboard
    await this.page.waitForURL(/\/dashboards|\/dashboard/, { timeout: 15_000 });
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Login as a specific role using Firebase or backend auth.
   * Defaults to the admin credentials from environment variables.
   */
  async loginAsAdmin(): Promise<void> {
    await this.login(
      process.env.ADMIN_EMAIL || 'admin@cattle-token.com',
      process.env.ADMIN_PASSWORD || 'Admin123!'
    );
  }

  /**
   * Check if the login page is displayed.
   */
  async isLoginPageVisible(): Promise<boolean> {
    return this.page.locator('input[type="email"], input[name="email"]').first().isVisible();
  }

  /**
   * Get the current page URL.
   */
  getUrl(): string {
    return this.page.url();
  }
}
