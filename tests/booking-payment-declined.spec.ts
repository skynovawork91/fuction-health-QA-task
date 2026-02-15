import { test, expect } from '@playwright/test';
import { ensureSignedIn } from './support/auth';
import { MemberDashboardPage } from './pages/MemberDashboardPage';
import { MemberBookingSelectScanPage } from './pages/MemberBookingSelectScanPage';
import { MemberBookingSchedulePage } from './pages/MemberBookingSchedulePage';
import { MemberBookingPaymentPage } from './pages/MemberBookingPaymentPage';

test('shows a clear error when payment is declined', async ({ page }) => {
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

  // Force card-entry path for this test (skip existing saved method if possible).
  await payment.payWithStripeCard({
    // Stripe test card that is always declined
    // https://docs.stripe.com/testing#cards
    cardNumber: '4000000000000002',
    expiry: '12 / 34',
    cvc: '123',
    postalCode: '10001',
  });

  await expect(page.getByText(/declined|unable to process|payment failed|try again/i)).toBeVisible();
});

