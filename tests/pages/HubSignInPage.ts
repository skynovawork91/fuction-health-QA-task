import { expect, type Locator, type Page } from '@playwright/test';

export class HubSignInPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;

  constructor(page: Page) {
    this.page = page;
    // Best-effort locators (adjust if app uses different labels/placeholders)
    this.emailInput = page.getByRole('textbox', { name: /email/i }).or(page.getByPlaceholder(/email/i));
    this.passwordInput = page.getByRole('textbox', { name: /password/i }).or(page.getByPlaceholder(/password/i));
    this.signInButton = page.getByRole('button', { name: /sign in|log in|continue/i });
  }

  async goto(signInUrl: string) {
    await this.page.goto(signInUrl, { waitUntil: 'domcontentloaded' });
    await expect(this.signInButton).toBeVisible();
  }

  async signIn(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }
}

