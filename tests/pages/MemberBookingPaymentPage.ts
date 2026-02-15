import { expect, type Locator, type Page } from '@playwright/test';
import { fillStripeCardDetails, type StripeCardDetails } from '../support/stripe';

export class MemberBookingPaymentPage {
  readonly page: Page;
  readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.continueButton = page.getByRole('button', { name: /^continue$/i });
  }

  async expectLoaded() {
    await expect(this.page.getByText(/reserve your appointment|choose a payment method/i)).toBeVisible();
  }

  async selectExistingPaymentMethodIfPresent() {
    // Screenshot shows Stripe Link as an option. If any method tile exists, clicking it is usually safe.
    const linkOption = this.page.getByText(/^link$/i).first();
    if (await linkOption.isVisible().catch(() => false)) {
      await linkOption.click();
      return true;
    }

    const anyPaymentTile = this.page
      .getByRole('button')
      .filter({ hasText: /card|credit|debit|link|ach/i })
      .first();

    if (await anyPaymentTile.isVisible().catch(() => false)) {
      await anyPaymentTile.click();
      return true;
    }

    return false;
  }

  async payWithStripeCard(details: StripeCardDetails) {
    // Some flows show a "Card" radio/tile first.
    const cardOption = this.page.getByText(/card|credit/i).first();
    if (await cardOption.isVisible().catch(() => false)) {
      await cardOption.click();
    }

    await fillStripeCardDetails(this.page, details);

    // Some Stripe payment elements require an extra "Pay"/"Submit" click; others use the page's Continue.
    const payButton = this.page.getByRole('button', { name: /pay|submit|confirm/i }).first();
    if (await payButton.isVisible().catch(() => false)) {
      await payButton.click();
      return;
    }

    await this.continue();
  }

  async continue() {
    await expect(this.continueButton).toBeEnabled();
    await this.continueButton.click();
  }
}

