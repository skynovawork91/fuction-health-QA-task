import { expect, type Locator, type Page } from '@playwright/test';

export class MemberDashboardPage {
  readonly page: Page;
  readonly bookAScanButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.bookAScanButton = page.getByRole('button', { name: /book a scan/i }).or(page.getByRole('link', { name: /book a scan/i }));
  }

  async expectLoaded() {
    // Dashboard screenshot shows "Appointments" section.
    await expect(this.page.getByText(/appointments/i)).toBeVisible();
  }

  async startBooking() {
    await expect(this.bookAScanButton).toBeVisible();
    await this.bookAScanButton.click();
  }

  async expectUpcomingAppointment(scanName: string) {
    await expect(this.page.getByText(new RegExp(scanName, 'i'))).toBeVisible();
    await expect(this.page.getByRole('button', { name: /reschedule|cancel/i })).toBeVisible();
  }
}

