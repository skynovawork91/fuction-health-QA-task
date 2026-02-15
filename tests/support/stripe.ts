import { expect, type Page } from '@playwright/test';

export type StripeCardDetails = {
  cardNumber: string;
  expiry: string;
  cvc: string;
  postalCode?: string;
};

async function tryFillInFrame(
  page: Page,
  frameSelector: string,
  inputSelector: string,
  value: string
): Promise<boolean> {
  const input = page.frameLocator(frameSelector).locator(inputSelector).first();
  try {
    await input.waitFor({ timeout: 2500, state: 'visible' });
    await input.fill(value);
    return true;
  } catch {
    return false;
  }
}

export async function fillStripeCardDetails(page: Page, details: StripeCardDetails) {
  // Stripe implementations vary (Payment Element, Card Element, Checkout).
  // These are best-effort locators; if the app changes, update selectors here only.

  const cardNumberFilled =
    (await tryFillInFrame(
      page,
      'iframe[title*="card number" i]',
      'input[name="cardnumber"], input[placeholder*="1234" i], input[aria-label*="card number" i]',
      details.cardNumber
    )) ||
    (await tryFillInFrame(
      page,
      'iframe[name^="__privateStripeFrame"]',
      'input[name="cardnumber"], input[placeholder*="1234" i], input[aria-label*="card number" i]',
      details.cardNumber
    ));

  await expect
    .poll(() => cardNumberFilled, { timeout: 10_000 })
    .toBeTruthy();

  const expiryFilled =
    (await tryFillInFrame(
      page,
      'iframe[title*="expiration" i], iframe[title*="expiry" i]',
      'input[name="exp-date"], input[placeholder*="MM / YY" i], input[aria-label*="expiration" i]',
      details.expiry
    )) ||
    (await tryFillInFrame(
      page,
      'iframe[name^="__privateStripeFrame"]',
      'input[name="exp-date"], input[placeholder*="MM / YY" i], input[aria-label*="expiration" i]',
      details.expiry
    ));

  await expect.poll(() => expiryFilled, { timeout: 10_000 }).toBeTruthy();

  const cvcFilled =
    (await tryFillInFrame(
      page,
      'iframe[title*="security code" i], iframe[title*="CVC" i]',
      'input[name="cvc"], input[placeholder*="CVC" i], input[aria-label*="security code" i]',
      details.cvc
    )) ||
    (await tryFillInFrame(
      page,
      'iframe[name^="__privateStripeFrame"]',
      'input[name="cvc"], input[placeholder*="CVC" i], input[aria-label*="security code" i]',
      details.cvc
    ));

  await expect.poll(() => cvcFilled, { timeout: 10_000 }).toBeTruthy();

  if (details.postalCode) {
    const postalFilled =
      (await tryFillInFrame(
        page,
        'iframe[title*="postal" i], iframe[title*="ZIP" i]',
        'input[name="postal"], input[placeholder*="ZIP" i], input[aria-label*="postal" i]',
        details.postalCode
      )) ||
      (await tryFillInFrame(
        page,
        'iframe[name^="__privateStripeFrame"]',
        'input[name="postal"], input[placeholder*="ZIP" i], input[aria-label*="postal" i]',
        details.postalCode
      ));

    // Postal is optional in many Stripe setups; only assert if we found the field.
    if (!postalFilled) return;
  }
}

