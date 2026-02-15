import { test, expect } from '@playwright/test';
import { ensureSignedIn } from './support/auth';
import { MemberDashboardPage } from './pages/MemberDashboardPage';
import { MemberBookingSelectScanPage } from './pages/MemberBookingSelectScanPage';
import { MemberBookingSchedulePage } from './pages/MemberBookingSchedulePage';
import { MemberBookingPaymentPage } from './pages/MemberBookingPaymentPage';

test('book an MRI scan (happy path, includes payment step)', async ({ page }) => {
  await ensureSignedIn(page);

  const dashboard = new MemberDashboardPage(page);
  await dashboard.expectLoaded();
  await dashboard.startBooking();

  const selectScan = new MemberBookingSelectScanPage(page);
  await selectScan.expectLoaded();
  await selectScan.selectScan('MRI Scan');
  await selectScan.continue();

  const schedule = new MemberBookingSchedulePage(page);
  await schedule.expectLoaded();
  await schedule.selectFirstLocationIfPresent();
  await schedule.pickFirstAvailableTimeSlot();
  await schedule.continue();

  const payment = new MemberBookingPaymentPage(page);
  await payment.expectLoaded();

  // Prefer using an already-saved payment method if present (keeps the test more stable).
  const usedExistingMethod = await payment.selectExistingPaymentMethodIfPresent();

  if (!usedExistingMethod) {
    // Stripe test card: Visa success
    await payment.payWithStripeCard({
      cardNumber: '4242424242424242',
      expiry: '12 / 34',
      cvc: '123',
      postalCode: '10001',
    });
  } else {
    await payment.continue();
  }

  // After successful payment, flow typically proceeds to the Medical Questionnaire.
  await expect(
    page.getByText(/general information|medical history|scan safety/i)
  ).toBeVisible();
});

