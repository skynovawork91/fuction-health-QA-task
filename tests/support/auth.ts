import { type Page } from '@playwright/test';
import { HubSignInPage } from '../pages/HubSignInPage';
import { env, requireCreds } from './env';

export async function ensureSignedIn(page: Page) {
  // Navigate to member portal; if unauthenticated, we expect a redirect to hub sign-in.
  await page.goto(env.memberPortalUrl, { waitUntil: 'domcontentloaded' });

  // Heuristic: if we see the hub sign-in path or a sign-in form, sign in then retry.
  const looksLikeHubSignIn =
    page.url().includes('/sign-in') || page.url().includes('staging-hub.ezra.com');

  if (looksLikeHubSignIn) {
    const { email, password } = requireCreds();
    const signIn = new HubSignInPage(page);
    await signIn.signIn(email, password);
    // After auth, the IdP usually redirects back to member portal.
    await page.waitForLoadState('domcontentloaded');
  }
}

