## Ezra booking flow – Playwright E2E

This repo contains **production-style Playwright E2E tests** (TypeScript + Page Object Model) for the Ezra **member booking flow** on staging, including the **payment step**.

### Setup

- **Prereqs**: Node.js 18+ (recommended: 20+)
- From repo root:

```bash
npm install
npx playwright install --with-deps
```

### Configure credentials (do not commit secrets)

1. Copy `.env.example` to `.env`
2. Set:
   - `EZRA_EMAIL`
   - `EZRA_PASSWORD` (**do not reset this password**)

### Run

```bash
npm test
```

Useful variants:

```bash
npm run test:headed
npm run test:ui
npm run report
```

### What’s automated (and why)

The automated specs are chosen to maximize business impact and catch high-severity regressions early:

- `tests/booking-success.spec.ts`
  - **Why**: Highest-value path (revenue + core user journey). Exercises scan selection + scheduling + payment and confirms the flow proceeds into the Medical Questionnaire.
- `tests/booking-payment-declined.spec.ts`
  - **Why**: Payments are failure-prone and high risk. Ensures **declines are handled gracefully** with a clear user error (reduces support burden + protects conversion).
- `tests/booking-scan-selection-validation.spec.ts`
  - **Why**: Cheap, stable guardrail test that validates critical UI state management (prevents “empty booking” / broken step transitions).

### Trade-offs & assumptions

- **Selectors**: The page objects use **role/text-based locators** because `data-testid` attributes were not provided in the prompt. If you add stable test IDs, update page objects to use them.
- **Scheduling stability**: Availability varies by date/time/location. The scheduling page object intentionally picks the **first visible time slot**.
- **Payment UI variance**: Stripe embeds can vary (Payment Element vs Card Element). The helper in `tests/support/stripe.ts` centralizes iframe selectors to keep changes localized.
- **Data hygiene**: These tests may create bookings on staging. In a production suite, I’d add an API-based cleanup step (cancel booking) or use isolated test accounts/fixtures.

### Scalability / what I’d add next

- **Test IDs** in the web apps (`data-testid`) for robust selectors and lower flake.
- **API layer** for setup/teardown (create member, create booking, cancel booking) to make tests fast and deterministic.
- **Auth state reuse** (`storageState`) to avoid logging in each test.
- **Contract tests** for key backend endpoints (booking creation, availability, payment intents, questionnaire).
- **Security assertions** as first-class tests (authorization matrix + negative tests).

