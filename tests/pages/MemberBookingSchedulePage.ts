import { expect, type Locator, type Page } from '@playwright/test';

export class MemberBookingSchedulePage {
  readonly page: Page;
  readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.continueButton = page.getByRole('button', { name: /^continue$/i });
  }

  async expectLoaded() {
    // Top stepper shows "Schedule your scan" in screenshot.
    await expect(this.page.getByText(/schedule your scan/i)).toBeVisible();
  }

  async selectFirstLocationIfPresent() {
    // Some schedules require picking a location card (often includes a "View on map" link).
    const locationCard = this.page.getByText(/view on map/i).first();
    if (await locationCard.isVisible().catch(() => false)) {
      // Clicking "View on map" may open a map; prefer clicking the card container when possible.
      await locationCard.click();
    }
  }

  async pickFirstAvailableTimeSlot() {
    // Right-side buttons like "11:30 AM", "2:30 PM", etc.
    const timeSlot = this.page
      .getByRole('button')
      .filter({ hasText: /\b\d{1,2}:\d{2}\s?(AM|PM)\b/i })
      .filter({ hasNotText: /unavailable|sold out/i })
      .first();

    await expect(timeSlot).toBeVisible();
    await timeSlot.click();
  }

  async continue() {
    await expect(this.continueButton).toBeEnabled();
    await this.continueButton.click();
  }
}

