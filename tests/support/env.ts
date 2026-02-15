import dotenv from 'dotenv';

dotenv.config();

export const env = {
  email: process.env.EZRA_EMAIL,
  password: process.env.EZRA_PASSWORD,
  memberPortalUrl: process.env.EZRA_MEMBER_PORTAL_URL ?? 'https://myezra-staging.ezra.com/',
  hubSignInUrl: process.env.EZRA_HUB_SIGN_IN_URL ?? 'https://staging-hub.ezra.com/sign-in/',
};

export function requireCreds() {
  if (!env.email) throw new Error('Missing required env var: EZRA_EMAIL');
  if (!env.password) throw new Error('Missing required env var: EZRA_PASSWORD');
  return { email: env.email, password: env.password };
}

