import { test, expect } from '@playwright/test';
import { ensureSignedIn } from './support/auth';
import { MemberDashboardPage } from './pages/MemberDashboardPage';
import { MemberBookingSelectScanPage } from './pages/MemberBookingSelectScanPage';

test('cannot continue until a scan is selected', async ({ page }) => {
  await ensureSignedIn(page);

  const dashboard = new MemberDashboardPage(page);
  await dashboard.expectLoaded();
  await dashboard.startBooking();

  const selectScan = new MemberBookingSelectScanPage(page);
  await selectScan.expectLoaded();

  await expect(selectScan.continueButton).toBeDisabled();

  await selectScan.selectScan('MRI Scan');
  await expect(selectScan.continueButton).toBeEnabled();
});

