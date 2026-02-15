## Ezra QA take-home submission

### Scope / environments used

- **Member-facing portal (staging)**: `https://myezra-staging.ezra.com/`
- **User-facing portal (staging hub sign-in)**: `https://staging-hub.ezra.com/sign-in/`
- **Stripe test data**: per Stripe testing docs (e.g., success `4242…`, decline `4000…0002`)

This submission includes:
- **Manual test design**: 15 prioritized test cases for the booking flow through payment (plus rationale for top 3).
- **Privacy integration test design**: prevent a member from accessing another member’s medical data, with example HTTP requests.
- **Security quality approach**: how to maintain security across 100+ sensitive endpoints, including tradeoffs/risks.
- **Automation**: Playwright E2E suite (2–3 tests) using a scalable **Page Object Model** with a short `README.md`.

---

### Question 1 — Part 1: 15 most important booking-flow test cases (most → least)

1. **End-to-end happy path booking (scan → schedule → pay → questionnaire starts)**
   - **Steps**: Sign in → Select `MRI Scan` → pick location/date/time → complete payment → proceed.
   - **Expected**: Booking succeeds; user advances to Medical Questionnaire (or booking confirmation); no errors.

2. **Payment declined handling (Stripe decline card)**
   - **Steps**: Follow happy path until payment → use decline test card.
   - **Expected**: Clear decline message; user remains on payment step; **no booking created**.

3. **Time slot conflict / double-book protection**
   - **Steps**: Attempt to book a slot that becomes unavailable (or run two parallel attempts).
   - **Expected**: One succeeds; the other sees “no longer available” and must re-pick.

4. **Availability integrity: scan selection affects available centers/times**
   - **Steps**: Select different scans → go to scheduling.
   - **Expected**: Locations/times update correctly; no “wrong scan” availability.

5. **Cannot proceed without selecting a scan**
   - **Steps**: Enter “Select your Scan” → try `Continue`.
   - **Expected**: `Continue` disabled (or inline validation) until a scan is selected.

6. **Cannot proceed without selecting a valid time**
   - **Steps**: Go to scheduling → do not pick a time → try `Continue`.
   - **Expected**: Blocked with clear validation.

7. **Back/forward navigation preserves state**
   - **Steps**: Select scan → go to schedule → go Back → forward again.
   - **Expected**: Prior selections persist; no state corruption.

8. **Pricing correctness from scan selection through payment**
   - **Steps**: Select scan with known price → proceed to payment summary.
   - **Expected**: Total matches selected plan; no mismatched plan/price.

9. **Promo code application**
   - **Steps**: Apply valid promo code; then invalid promo.
   - **Expected**: Valid updates total correctly; invalid shows clear error; totals remain correct.

10. **Saved payment method path (e.g., Link) works**
   - **Steps**: Choose existing method → confirm.
   - **Expected**: Payment succeeds without re-entry; clear confirmation.

11. **Payment interruption recovery**
   - **Steps**: Start payment → refresh/close tab → return to booking.
   - **Expected**: Resume safely or re-initiate cleanly; no duplicate charges.

12. **Duplicate booking prevention**
   - **Steps**: Create booking → attempt another booking that should be prevented (same slot or policy constraint).
   - **Expected**: Prevented or handled consistently with clear messaging.

13. **Questionnaire gating: “Another person” stops flow (privacy guardrail)**
   - **Steps**: Begin questionnaire → choose “Another person”.
   - **Expected**: User cannot proceed; instructed to create separate account; refund guidance appears.

14. **Government ID upload validation**
   - **Steps**: Upload supported file; then unsupported type/oversize file.
   - **Expected**: Valid accepted; invalid rejected with clear error; no crash.

15. **Dashboard reflects booking + reschedule/cancel entry points**
   - **Steps**: After booking, view dashboard.
   - **Expected**: Appointment card present with correct scan/location/date/time; reschedule/cancel available.

---

### Question 1 — Part 2: Why the top 3 are most important

1. **Happy path booking**: Core revenue and user journey. Any regression directly impacts conversion and operations.
2. **Payment declined handling**: Payments are failure-prone and high-risk. Must fail safely (no accidental booking) with a clear UX.
3. **Time slot conflict protection**: Availability is race-prone. Prevents double-booking and reduces refunds/support burden.

---

### Question 2 — Part 1: Privacy-focused integration test (prevent cross-member access)

**Test: Member A cannot access Member B’s Medical Questionnaire (BOLA/IDOR prevention)**

- **Setup**:
  - Create two members: **A** and **B**
  - Ensure **B** has a booking and has started the Medical Questionnaire (data exists)
- **Execution**:
  - Authenticate as **A**
  - Attempt to read/update **B**’s questionnaire by directly referencing **B**’s resource identifiers
- **Assertions**:
  - Returns **403** (preferred) or **404** (acceptable) for cross-member access
  - Response contains **no sensitive fields** (no partial leakage)
  - Audit log (if present) records an authorization failure event

---

### Question 2 — Part 2: HTTP requests (written requisitions)

The staging portals use OAuth-style token issuance and the Medical Questionnaire (MQ) submission endpoints under `stage-api.ezra.com`.

#### 1) Obtain access tokens (Member A and Member B)

Observed token endpoint:
- `POST https://stage-api.ezra.com/individuals/member/connect/token`

```bash
# Member A token → TOKEN_A
curl -s -X POST "https://stage-api.ezra.com/individuals/member/connect/token" \
  -H "content-type: application/x-www-form-urlencoded" \
  --data-urlencode "grant_type=password" \
  --data-urlencode "scope=openid offline_access profile roles" \
  --data-urlencode "client_id={{CLIENT_ID}}" \
  --data-urlencode "username={{A_EMAIL}}" \
  --data-urlencode "password={{A_PASSWORD}}"

# Member B token → TOKEN_B
curl -s -X POST "https://stage-api.ezra.com/individuals/member/connect/token" \
  -H "content-type: application/x-www-form-urlencoded" \
  --data-urlencode "grant_type=password" \
  --data-urlencode "scope=openid offline_access profile roles" \
  --data-urlencode "client_id={{CLIENT_ID}}" \
  --data-urlencode "username={{B_EMAIL}}" \
  --data-urlencode "password={{B_PASSWORD}}"
```

#### 2) Discover B’s MQ submission ID (e.g., from Network tab)

Observed MQ endpoint pattern (submission-scoped):
- `POST https://stage-api.ezra.com/diagnostics/api/medicaldata/forms/mq/submissions/{submissionId}/data`

Example payload shapes observed:
- `{"hasAnswer":true,"key":"ethnicOrigin","value":"\"whiteOrCaucasian\""}`
- `{"hasAnswer":true,"key":"pcpDescription","value":"{...json...}"}`

#### 3) Negative tests (BOLA/IDOR): Member A attempts to write to Member B submission

```bash
# As Member B: baseline write (should succeed) — confirms the submissionId is valid for B
curl -i -X POST "https://stage-api.ezra.com/diagnostics/api/medicaldata/forms/mq/submissions/{{B_SUBMISSION_ID}}/data" \
  -H "authorization: Bearer {{TOKEN_B}}" \
  -H "content-type: application/json" \
  -d '{"hasAnswer":true,"key":"ethnicOrigin","value":"\"whiteOrCaucasian\""}'
```

```bash
# As Member A: attempt the SAME write to B's submission (should be denied)
curl -i -X POST "https://stage-api.ezra.com/diagnostics/api/medicaldata/forms/mq/submissions/{{B_SUBMISSION_ID}}/data" \
  -H "authorization: Bearer {{TOKEN_A}}" \
  -H "content-type: application/json" \
  -d '{"hasAnswer":true,"key":"ethnicOrigin","value":"\"whiteOrCaucasian\""}'

# EXPECT: 403 (preferred) or 404 (acceptable) and no sensitive data in body
```

```bash
# As Member A: attempt a different field update to B's submission (still denied)
curl -i -X POST "https://stage-api.ezra.com/diagnostics/api/medicaldata/forms/mq/submissions/{{B_SUBMISSION_ID}}/data" \
  -H "authorization: Bearer {{TOKEN_A}}" \
  -H "content-type: application/json" \
  -d '{"hasAnswer":true,"key":"pcpDescription","value":"{\"pcpFirstName\":\"Chris\"}"}'

# EXPECT: 403/404
```

#### 4) Optional negative read test (if a corresponding GET exists)

If the API provides a read endpoint (commonly either `/data` via GET or a `/submissions/{id}` resource),
repeat the same cross-member test:

```bash
curl -i -X GET "https://stage-api.ezra.com/diagnostics/api/medicaldata/forms/mq/submissions/{{B_SUBMISSION_ID}}/data" \
  -H "authorization: Bearer {{TOKEN_A}}"

# EXPECT: 403/404
```

#### 5) Other relevant endpoints observed (privacy/security implications)

In addition to MQ submission writes, I observed these endpoints during the flow. They’re not the primary BOLA target, but they are important for overall privacy/security.

**OAuth token issuance**
- `POST https://stage-api.ezra.com/individuals/member/connect/token`
- **Checks**:
  - Rate limiting / brute-force protection on `grant_type=password`
  - Refresh token handling (rotation/replay detection if supported)
  - Tokens never appear in URLs or third-party telemetry; minimize logging

**Analytics / tracking**
- `POST https://freshpaint-dot-function-health-prod-env.uc.r.appspot.com/track`
- **Checks**:
  - Ensure **no questionnaire answers / PHI** are sent (e.g., `pcpDescription`, ethnic origin, DOB, submission IDs)
  - Allowlist event properties; block unknown properties by default
  - Verify encryption in transit and vendor access controls/retention

---

### Question 2 — Part 3: Managing security quality across 100+ sensitive endpoints

- **Centralize authn/authz**: mandatory middleware; deny-by-default.
- **Resource-based authorization**: enforce “caller can access only owned member resources” (prevents BOLA/IDOR).
- **Automated authz matrix**: integration tests for roles (self, other member, admin/provider, unauthenticated).
- **Schema validation**: strict request/response schemas; prevent over-posting + unintended field exposure.
- **Safe logging + audit**: no PHI/PII in logs; audit reads/writes and authorization failures.
- **Continuous tooling**: SAST, dependency scanning, secrets scanning, DAST on staging, periodic pen tests (BOLA-focused).

**Tradeoffs / risks**
- **Cost & complexity**: policy framework + test harness upfront investment.
- **Potential flake**: DAST/integration tests on unstable environments; mitigate with fixtures/contract tests.
- **Policy readability**: centralized policies can get complex; mitigate with policy-as-code reviews and observability.
- **403 vs 404**: 404 reduces enumeration; 403 is clearer for debugging—either is acceptable if no leakage + auditing.

