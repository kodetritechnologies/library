# Security Audit Report — Apna Abhyas Indore (`library`)

- **Date:** 2026-12-27
- **Repository:** `d:\CodeTriTechnologies\Projects\E-commerce\library`
- **Framework:** Next.js 16.5.0 (App Router) + React 19.3.1 + MongoDB / Mongoose 9.13.6 + Razorpay
- **Audit Skill:** [`cloudflare/security-audit-skill`](https://github.com/cloudflare/security-audit-skill.git) (installed at `~/.gemini/config/skills/security-audit`)
- **Mode:** Defensive, source-only static review (no target code executed, no external network calls made)

> **Scope & Limitations**
> - `advise.cjs` mapped the repository to **22 units / 193 files** with no `THREAT-MODEL.md` present.
> - This report was produced by direct source inspection following the skill's severity scale, boundary-failure rules, and finding format.
> - No code was executed, and external steps (sending package names to OSV, fetching dependency source archives, and spawning ~72 delegated sub-agents) were **not** run without explicit user approval. See **Recommended Next Steps** at the end for those checks.

---

## Executive Summary

| Severity | Count | Summary |
| :--- | :---: | :--- |
| **Critical** | 2 | Hardcoded static OTP (`"123456"`) for admin & customer login; cross-booking Razorpay order mismatch on payment verification |
| **High** | 3 | Client-controlled `durationDays` in online order creation; missing rate limiting / attempt caps on login, OTP verify, and password reset; non-atomic payment/coupon handling & webhook secret fallback |
| **Medium** | 6 | Unauthenticated booking notes tampering (and coupon regex parsing from notes); hardcoded dev JWT secret fallback & unpinned JWT algorithms; in-memory unbounded rate limiter & spoofable `x-forwarded-for`; `secure` cookie flag trusting `x-forwarded-proto`; plaintext third-party secrets in MongoDB; unauthenticated `POST /api/bookings` spam & cross-email pollution |
| **Low / Informational** | 5 | Non-constant-time `CRON_SECRET` comparison; `devOtp` returned when `NODE_ENV !== "production"`; unsalted SHA-256 OTP hashing; missing `X-Content-Type-Options: nosniff` on uploads; unnecessary `strict: false` on customer profile update |

**Positive Security Practices Observed**
- Bcrypt password hashing (`bcryptjs`) is used for both admin and customer accounts.
- `generateSearchQuery` properly escapes regex metacharacters, preventing ReDoS/regex injection.
- `app/api/upload/route.ts` validates MIME type, 5 MB file size limit, and **image magic bytes** before saving files, and uses random filenames.
- `app/api/uploads/[filename]/route.ts` sanitizes filenames with `path.basename` and restricts extensions to safe image types.
- `app/api/payment/verify/route.ts` and `webhook/route.ts` use `crypto.timingSafeEqual` for HMAC signature comparison.
- `app/api/seats/route.ts` and `app/api/lockers/student/route.ts` strip student PII for non-admin callers.
- `app/api/customers/route.ts` and `app/api/customers/[id]/route.ts` exclude `-password -otp -otpExpiresAt` from API responses.
- `lib/seed.ts` refuses to fall back to a default admin password when `NODE_ENV === "production"`.
- No `eval`, `new Function`, `child_process`, or unsafe user-controlled `dangerouslySetInnerHTML` sinks were found (the single `dangerouslySetInnerHTML` in `app/layout.tsx` renders static `jsonLd`).
- `.env*` is properly listed in `.gitignore`.

---

## Findings

### [CRITICAL-1] Hardcoded Static OTP (`"123456"`) Enables Full Admin & Customer Account Takeover

- **Locations:**
  - [app/api/auth/otp/send/route.ts#L59](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/send/route.ts#L59) (Admin/Staff login)
  - [app/api/auth/otp/send/route.ts#L142](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/send/route.ts#L142) (Customer login)
- **Boundary Violated:** Unauthenticated attacker → Admin / Staff / Customer session (`adminToken` / `customerToken`).
- **Details:**
  Both the admin and customer branches of `/api/auth/otp/send` assign a fixed literal OTP (`const otp = "123456";`) instead of a cryptographically random value (unlike `forgot-password/route.ts`, which already uses `crypto.randomInt(100000, 1000000)`).
  Any unauthenticated caller who knows an active admin/staff email or any student phone/email can request an OTP and verify it with `123456` to obtain a valid 7-day JWT session cookie.
- **Impact:** Complete takeover of any admin, staff, or customer account.
- **Fix:**
  Replace both hardcoded literals with `String(crypto.randomInt(100000, 1000000))`. If a fixed test OTP is ever needed locally, gate it strictly behind `process.env.NODE_ENV !== "production"` and an explicit opt-in flag (`ALLOW_DEV_STATIC_OTP === "true"`).

---

### [CRITICAL-2] Cross-Booking Payment Order Mismatch in `/api/payment/verify`

- **Location:** [app/api/payment/verify/route.ts#L34-L37](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L34-L37) and lines [128-165](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L128-L165)
- **Boundary Violated:** Authenticated/unauthenticated payer → Arbitrary booking payment state.
- **Details:**
  When `dbBookingId` is supplied in the request body, the handler loads the booking by `_id` rather than by `razorpayOrderId`. After verifying the HMAC signature of `${razorpay_order_id}|${razorpay_payment_id}`, it **never checks that `booking.razorpayOrderId === razorpay_order_id`**.
  It then unconditionally marks `booking.status = "confirmed"`, `booking.paymentStatus = "paid"`, and `booking.amountPaid = booking.planPrice - (booking.discount || 0)`.
- **Impact:** A valid payment signature from a low-value (or previously paid) Razorpay order can be replayed against a different high-value `dbBookingId` to mark it paid without paying its amount.
- **Fix:**
  1. Require `booking.razorpayOrderId === razorpay_order_id` before accepting the signature (return `400` if mismatched).
  2. Prefer looking up the booking directly by `{ razorpayOrderId: razorpay_order_id }`, and if `dbBookingId` is provided, verify `String(booking._id) === String(dbBookingId)`.
  3. Also ensure the route handles idempotency atomically so the same `razorpay_payment_id` cannot credit multiple bookings.

---

### [HIGH-1] Client-Controlled `durationDays` in Online Order Creation

- **Location:** [app/api/payment/create-order/route.ts#L49-L50](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/create-order/route.ts#L49-L50)
- **Boundary Violated:** Customer → Server-side billing / membership validity integrity.
- **Details:**
  When creating a new booking for online payment, `planPrice` is correctly loaded from the database `Plan`, but `durationDays` is taken directly from the request body:
  ```ts
  const durationDays = Math.max(1, Number(body.durationDays) || 30);
  const endDate = computeEndDate(startDate, durationDays);
  ```
  There is no upper bound or plan-duration mapping enforced server-side.
- **Impact:** A customer can pay the price of a 1-month plan while supplying an arbitrarily large `durationDays` value (e.g., thousands of days) to extend membership validity indefinitely.
- **Fix:**
  Derive `durationDays` from the authoritative `Plan` record in MongoDB (e.g., store a numeric `durationDays` field on `Plan`), or strictly allowlist supported durations and scale `payable` accordingly.

---

### [HIGH-2] Missing Rate Limiting & Per-Account Attempt Caps on Authentication Endpoints

- **Locations:**
  - [app/api/auth/login/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/login/route.ts) — no rate limiting at all.
  - [app/api/auth/reset-password/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/reset-password/route.ts) — no rate limiting at all.
  - [app/api/auth/otp/verify/route.ts#L12-L19](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/verify/route.ts#L12-L19) — IP-only limit (12/min), no per-account lockout or failed-attempt invalidation.
- **Boundary Violated:** Unauthenticated attacker → Account authentication & 6-digit OTP confidentiality.
- **Details:**
  Because `/api/auth/login` and `/api/auth/reset-password` have no rate limits, password spraying and 6-digit OTP brute forcing are unthrottled. On `/api/auth/otp/verify`, the limit is keyed only by IP (derived from `x-forwarded-for`), with no cap on failed attempts per account and no OTP invalidation after repeated failures.
  In addition, `/api/auth/otp/verify` (customer branch) does not verify `customer.isActive !== false` before issuing a session token.
- **Impact:** Brute-force guessing of 6-digit OTPs or weak passwords, and deactivated customers potentially obtaining valid sessions via OTP.
- **Fix:**
  1. Add both per-IP and per-identifier rate limiting to `/api/auth/login`, `/api/auth/otp/verify`, and `/api/auth/reset-password`.
  2. Track `otpAttempts` on `Admin` and `Customer`; invalidate `otp` and `otpExpiresAt` after 5 failed attempts.
  3. Check `customer.isActive !== false` in `/api/auth/otp/verify` (customer branch) and `/api/auth/login` (customer branch).

---

### [HIGH-3] Webhook Secret Fallback to API Secret & Non-Atomic Payment Recording

- **Locations:**
  - [app/api/payment/webhook/route.ts#L25-L28](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts#L25-L28)
  - [app/api/payment/webhook/route.ts#L82-L115](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts#L82-L115)
  - [app/api/payment/verify/route.ts#L166-L198](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L166-L198)
- **Boundary Violated:** External webhook / concurrent client callback → Financial ledger integrity.
- **Details:**
  1. If `webhookSecret` is not configured, the webhook handler falls back to `liveKeySecret` or `testKeySecret`. Razorpay webhook signatures are intended to use a dedicated webhook secret; reusing API key secrets broadens blast radius and can cause silent misconfiguration.
  2. Both `verify` and `webhook` perform a check-then-create sequence (`Payment.findOne({ transactionRef })` followed by `Payment.create(...)` and `Coupon.updateOne(..., { $inc: { usedCount: 1 } })`). Concurrent delivery of client verification and webhook can race to create duplicate `Payment` entries and double-increment coupon usage.
- **Impact:** Duplicate financial ledger rows and inaccurate coupon usage accounting under concurrent callbacks.
- **Fix:**
  1. Require a dedicated `webhookSecret` (or `RAZORPAY_WEBHOOK_SECRET`) and fail closed with `500` if absent.
  2. Add a unique sparse index on `Payment.transactionRef` and handle duplicate key errors (`11000`) as idempotent success.
  3. Use an atomic conditional update on `Booking` (e.g., transitioning `paymentStatus` from non-`"paid"` to `"paid"`) before incrementing `Coupon.usedCount`.

---

### [MEDIUM-1] Unauthenticated Booking Notes Tampering & Coupon Parsing from Untrusted Notes

- **Locations:**
  - [app/api/payment/fail/route.ts#L5-L34](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/fail/route.ts#L5-L34)
  - [app/api/payment/verify/route.ts#L190-L192](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L190-L192)
  - [app/api/payment/webhook/route.ts#L108-L110](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts#L108-L110)
- **Boundary Violated:** Unauthenticated caller → Booking `notes` and coupon usage counters.
- **Details:**
  `POST /api/payment/fail` requires no authentication or ownership check and appends arbitrary client-supplied `reason` text directly into `booking.notes` for any unpaid booking. Both `verify` and `webhook` fall back to regex-parsing `Coupon:\s*([A-Z0-9_-]+)` from `booking.notes` to decide which coupon's `usedCount` to increment.
- **Impact:** Any unauthenticated user can pollute unpaid booking records with arbitrary text and manipulate coupon usage counts (exhausting `maxUses` coupons early).
- **Fix:**
  1. Require `getCustomerSession()` and ownership verification in `POST /api/payment/fail`, and cap/sanitize `reason` length.
  2. Remove the regex fallback on `booking.notes` in `verify` and `webhook`; rely strictly on the structured `booking.couponCode` field.

---

### [MEDIUM-2] Hardcoded Dev Fallback JWT Secret & Unpinned Verification Algorithms

- **Locations:**
  - [lib/jwt.ts#L3-L12](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/jwt.ts#L3-L12) and line [27](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/jwt.ts#L27)
  - [proxy.ts#L4-L18](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/proxy.ts#L4-L18)
- **Boundary Violated:** Session token integrity (defense-in-depth / non-production deployments).
- **Details:**
  Both files share a hardcoded fallback secret (`"apna_abhyas_indore_local_dev_only_secret"`) whenever `JWT_SECRET` is unset and `NODE_ENV !== "production"`. If a staging or preview server runs without `NODE_ENV=production`, anyone with source access can forge arbitrary `admin` JWTs.
  Additionally, `jwt.verify(token, ...)` and `jwtVerify(token, ...)` do not explicitly pin `algorithms: ["HS256"]`.
- **Impact:** Complete authentication bypass in any non-production or misconfigured environment where `JWT_SECRET` is missing.
- **Fix:**
  Require `JWT_SECRET` in all environments (or generate a random ephemeral secret per process in local dev so it is never predictable in source), and pin `algorithms: ["HS256"]` in both `jsonwebtoken.verify` and `jose.jwtVerify`.

---

### [MEDIUM-3] Unbounded In-Memory Rate Limiter & Spoofable `x-forwarded-for`

- **Location:** [lib/rate-limit.ts#L1-L28](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/rate-limit.ts#L1-L28)
- **Boundary Violated:** Availability / rate-limit enforcement.
- **Details:**
  1. `hits` is an in-memory `Map` with no periodic cleanup or max-size eviction. Under high traffic with distinct keys (e.g., spoofed IPs or emails), memory grows without bound. In multi-instance or serverless deployments, limits are also not shared across workers.
  2. `getClientIp` trusts the leftmost value of `x-forwarded-for`, which a client can spoof unless overwritten by a trusted reverse proxy.
- **Impact:** Rate-limit bypass on OTP/booking/contact endpoints and gradual memory exhaustion.
- **Fix:**
  Use a shared store (e.g., Redis / Upstash) in production, or add TTL pruning and a maximum map size for single-instance use. Ensure the reverse proxy overwrites/strips untrusted `x-forwarded-for` values.

---

### [MEDIUM-4] `secure` Cookie Flag Derived from `x-forwarded-proto` Header

- **Locations:**
  - [app/api/auth/login/route.ts#L67](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/login/route.ts#L67) & line [112](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/login/route.ts#L112)
  - [app/api/auth/register/route.ts#L76](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/register/route.ts#L76)
  - [app/api/auth/otp/verify/route.ts#L73](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/verify/route.ts#L73) & line [130](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/verify/route.ts#L130)
- **Boundary Violated:** Cookie transport confidentiality.
- **Details:**
  Session cookies set `secure: req.headers.get("x-forwarded-proto") === "https"`. If a deployment does not forward this header accurately (or accepts direct HTTP requests with a spoofed header), cookies may be issued without the `Secure` attribute.
- **Impact:** Risk of session token transmission over plaintext HTTP.
- **Fix:**
  Set `secure: process.env.NODE_ENV === "production"` unconditionally in production (or verify trusted proxy configuration).

---

### [MEDIUM-5] Third-Party Credentials Stored in Plaintext in MongoDB

- **Locations:**
  - [app/api/admin/smtp-settings/route.ts#L88-L100](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/admin/smtp-settings/route.ts#L88-L100) (`pass`)
  - [app/api/admin/whatsapp-settings/route.ts#L68-L76](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/admin/whatsapp-settings/route.ts#L68-L76) (`accessToken`)
  - [app/api/admin/payment-settings/route.ts#L70-L79](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/admin/payment-settings/route.ts#L70-L79) (`testKeySecret`, `liveKeySecret`, `webhookSecret`)
- **Boundary Violated:** Secret confidentiality at rest.
- **Details:**
  SMTP passwords, WhatsApp Cloud API access tokens, and Razorpay live/webhook secrets are stored unencrypted in the `Setting` and `PaymentConfig` MongoDB collections. Note that `GET` endpoints safely mask them (`passSet`, `accessTokenSet`, etc.).
- **Impact:** Any database read exposure, backup leak, or compromised read-only DB credential immediately discloses live payment and messaging credentials.
- **Fix:**
  Prefer environment variables / secret manager for production secrets. If DB storage is required, encrypt secret fields at rest using AES-256-GCM with a key stored outside the database.

---

### [MEDIUM-6] Unauthenticated `POST /api/bookings` Allows Booking Spam & Email Pollution

- **Location:** [app/api/bookings/route.ts#L85-L105](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/route.ts#L85-L105)
- **Boundary Violated:** Unauthenticated caller → Customer booking history & seat queue integrity.
- **Details:**
  `POST /api/bookings` permits unauthenticated requests with arbitrary `customerEmail` and `customerName`. Because `GET /api/bookings` and `app/dashboard/receipt/[id]/page.tsx` return bookings matching `customerEmail`, an attacker can inject unsolicited pending booking entries into any student's dashboard.
- **Impact:** Spam bookings polluting the admin panel and another customer's dashboard view.
- **Fix:**
  Either require authentication for `POST /api/bookings`, or avoid linking unauthenticated guest bookings to an existing customer's dashboard purely by unverified `customerEmail`.

---

### [LOW / INFORMATIONAL] Hardening Notes

1. **Non-constant-time `CRON_SECRET` comparison** ([app/api/cron/reminders/route.ts#L12-L13](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/cron/reminders/route.ts#L12-L13)): Use `crypto.timingSafeEqual` after checking equal buffer lengths.
2. **`devOtp` returned in API response outside production** ([app/api/auth/forgot-password/route.ts#L56-L60](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/forgot-password/route.ts#L56-L60)): Ensure staging/preview environments run with `NODE_ENV=production` or remove `devOtp` from HTTP responses completely.
3. **Unsalted SHA-256 OTP hashing** ([lib/helpers/otp.ts#L3-L5](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/helpers/otp.ts#L3-L5)): Use HMAC-SHA256 with a server secret (e.g., `JWT_SECRET` or dedicated `OTP_SECRET`) so a leaked DB hash cannot be trivially inverted across the 10^6 OTP space.
4. **Missing `X-Content-Type-Options: nosniff` header** ([app/api/uploads/[filename]/route.ts#L30-L33](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/uploads/%5Bfilename%5D/route.ts#L30-L33)): Add `"X-Content-Type-Options": "nosniff"` when serving uploaded files.
5. **Unnecessary `strict: false` on Mongoose update** ([app/api/customers/route.ts#L61](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/customers/route.ts#L61)): Remove `strict: false` from `Customer.findByIdAndUpdate` so schema constraints remain enforced even if the `update` object changes in the future.
6. **Account enumeration hint on Admin OTP send** ([app/api/auth/otp/send/route.ts#L52-L56](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/send/route.ts#L52-L56)): Returns `404` when an admin email does not exist, allowing callers to probe valid staff/admin emails.

---

## Facts for Owners / External Validation Required

These items could not be verified from repository source alone:
1. **Production Environment Variables:** Confirm `NODE_ENV=production`, a strong random `JWT_SECRET`, `CRON_SECRET`, and a dedicated `RAZORPAY_WEBHOOK_SECRET` are set in production.
2. **Reverse Proxy Headers:** Confirm the hosting/proxy layer strips untrusted `x-forwarded-for` and `x-forwarded-proto` headers from client requests.
3. **Dependency Advisories (OSV / `npm audit`):** Public dependency names and versions were **not** sent to OSV or the npm registry. Run `npm audit` or approve the skill's `deps/scan-deps.cjs` check to audit locked packages (e.g., `next`, `mongoose`, `jsonwebtoken`, `jose`, `nodemailer`, `razorpay`).
4. **Security Headers / CSP:** `next.config.ts` does not define HTTP security headers (`Content-Security-Policy`, `X-Frame-Options`, `Referrer-Policy`, `Strict-Transport-Security`). Verify whether these are injected at the CDN/reverse proxy layer.
5. **Threat Model (`THREAT-MODEL.md`):** Consider adding a `THREAT-MODEL.md` so future incremental audits and CI diff reviews know your exact trust boundaries and accepted risks.

---

## Recommended Fix Order

1. **Immediate (Today):** Fix **CRITICAL-1** (remove hardcoded `"123456"` OTP) and **CRITICAL-2** (verify `booking.razorpayOrderId === razorpay_order_id` in `/api/payment/verify`).
2. **Short-term (This Week):** Fix **HIGH-1** (server-side `durationDays`), **HIGH-2** (rate limits + OTP attempt lockout + `isActive` check), and **HIGH-3** (dedicated webhook secret + atomic payment idempotency).
3. **Before Next Release:** Address **MEDIUM-1** through **MEDIUM-6**, add HTTP security headers in `next.config.ts`, and run `npm audit` to check dependencies.
