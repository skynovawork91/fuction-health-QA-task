import { expect, type Locator, type Page } from '@playwright/test';

export class MemberBookingSelectScanPage {
  readonly page: Page;
  readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.continueButton = page.getByRole('button', { name: /^continue$/i });
  }

  async expectLoaded() {
    await expect(this.page.getByRole('heading', { name: /select your scan/i })).toBeVisible();
  }

  async selectScan(scanName: string) {
    // Cards appear to contain the scan name as prominent text.
    const scanCardText = this.page.getByText(scanName, { exact: false }).first();
    await expect(scanCardText).toBeVisible();
    await scanCardText.click();
  }

  async continue() {
    await expect(this.continueButton).toBeEnabled();
    await this.continueButton.click();
  }
}

