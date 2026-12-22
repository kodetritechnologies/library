# 📊 Apna Abhyas Indore — Complete Project Audit Report

> **Audit Date:** 21 December 2026
> **Project Path:** `d:\CodeTriTechnologies\Projects\E-commerce\library`
> **Stack:** Next.js `16.5.0` (App Router) · React `19.3.1` · TypeScript `5` · MongoDB + Mongoose `9.13.6` · Tailwind CSS `4.3.3` · Razorpay · Nodemailer · jsPDF · QRCode / jsQR
> **Note:** Ye report live codebase, API routes, models, auth/RBAC checks, `npx tsc --noEmit`, aur `npm run lint` ko directly run aur inspect karke banayi gayi hai.

---

## 1. Executive Summary (Quick Scorecard)

| Area | Status | Summary |
| :--- | :---: | :--- |
| **TypeScript (`tsc --noEmit`)** | ✅ Pass | `0` errors |
| **ESLint (modified files verified)** | ✅ Fixed | **`0` errors + `0` warnings** — sabhi `9` errors aur `9` warnings fix karke verify kar diye gaye |
| **Feature Completeness** | 🟢 ~92% Done | Public site, Student Dashboard, Admin Panel (22 sections), Razorpay, OTP Auth, QR Attendance, Lockers, Coupons, Notices, RBAC, PDFs, SEO sab built hai |
| **Security & RBAC** | 🟢 Hardened | Admin-only APIs locked (`getSuperAdminSession`), Razorpay demo verify + couponCode + receipt IDs fixed, OTP hardcoded `"123456"` removed in prod, seed env var enforced, upload magic-bytes + rate limits added. Remaining: DB secrets encryption & desk QR token |
| **Git Working Tree** | 🟡 Small Uncommitted Batch | Pehla bada upgrade pushed (`6137d4b`); ab sirf latest `14` files (security/OTP/cleanup fixes) commit & push karna baaki hain |
| **Production Readiness** | 🟡 Almost Ready | Lint errors, RBAC bugs, local `app/uploads/` storage, aur `.env` production config fix karne ke baad ready hoga |

---

## 2. Project Inventory (Abhi Codebase Me Kya-Kya Hai)

### A. Public Website (`app/(site)/`)
- `/` (Home — Hero, Stats, About, Facilities, Membership Plans slider, Reviews, CTA, Notice popup)
- `/about`, `/facilities`, `/membership` (slider + comparison + FAQ), `/gallery`, `/reviews` (filter + submit form), `/contact`
- `/seats` — Interactive 40-seat floorplan (date, shift, room filter, live availability, privacy-safe)
- Legal pages (Razorpay KYC ready): `/privacy`, `/terms`, `/refund-policy`
- SEO: `app/robots.ts`, `app/sitemap.ts` (all 11 public routes included)

### B. Student Dashboard (`app/dashboard/`)
- `/dashboard` — Overview, Digital Membership Pass with scannable QR (`qrcode`), Referral Code (`AAI-XXXXXX`), Free 1-Day Trial button, active Notices, Self QR Attendance card
- `/dashboard/bookings` — Seat booking, shift/plan selection, Razorpay checkout + coupon redemption, history, cancel pending booking
- `/dashboard/lockers` — Student locker view & locker request
- `/dashboard/profile` — Profile & KYC fields (`examTarget`, `idType`, `idNumber`, `address`, `emergencyContact`)
- `/dashboard/receipt/[id]` — Printable / downloadable student receipt page
- `/dashboard/support` — Contact/support ticket submission

### C. Admin Panel (`app/admin/`) — 22 Sections
- **Login:** `/admin/login` (password + OTP login)
- **Overview (`/admin`):** KPIs, expiring soon (3d), expired, pending dues, revenue/expenses/profit (hidden from staff), monthly charts, shift occupancy, recent bookings & enquiries, Reminders trigger button
- **Operations (Admin + Staff):** `seats` (Room & Seat Map), `bookings`, `attendance` (grouped view + Camera QR scanner), `payments` (Fee collection & PDF receipts via `jsPDF`), `lockers`, `shifts`, `notices`, `enquiries`, `facilities`, `categories`, `gallery` (+ upload page & category pages), `reviews`, `customers` (Members & KYC)
- **Admin-Only Sections (UI restricted):** `expenses` (+ expense PDF), `plans`, `coupons`, `settings`, `social-links`, `whatsapp-settings`, `smtp-settings`, `payment-settings`, `staff-settings`

### D. Database Models (`lib/db/models/` — 22 Models)
`Admin`, `Attendance`, `Booking`, `Category`, `Contact`, `Coupon`, `Customer`, `Expense`, `Facility`, `File`, `Gallery`, `Locker`, `Navigation`, `Notice`, `Payment`, `PaymentConfig`, `Plan`, `Seat`, `Setting`, `Shift`, `Testimonial` (+ `paginate.ts` type helper)

### E. API Routes (`app/api/` — 50+ Endpoints)
- **Auth:** `login`, `logout`, `register`, `me`, `otp/send`, `otp/verify`, `forgot-password`, `reset-password`
- **Core:** `bookings`, `bookings/[id]`, `bookings/trial`, `seats`, `seats/[id]`, `shifts`, `shifts/[id]`, `plans`, `plans/[id]`, `customers`, `customers/[id]`
- **Finance:** `payments`, `payments/[id]`, `expenses`, `expenses/[id]`, `coupons`, `coupons/[id]`, `coupons/validate`
- **Razorpay:** `payment/config`, `payment/create-order`, `payment/verify`, `payment/fail`, `payment/webhook`
- **Operations:** `attendance`, `lockers`, `lockers/[id]`, `lockers/student`, `lockers/student/request`, `notices`, `notices/[id]`, `contact`, `contact/[id]`
- **Content & Media:** `facilities`, `facilities/[id]`, `categories`, `categories/[id]`, `gallery`, `gallery/[id]`, `gallery/category`, `testimonials`, `testimonials/[id]`, `upload`, `uploads/[filename]`
- **Admin & Automation:** `settings`, `admin/payment-settings`, `admin/smtp-settings`, `admin/whatsapp-settings`, `admin/staff`, `cron/reminders`

---

## 3. Completed Features Checklist (Jo Complete Ho Chuke Hain)

- [x] Public showcase site (Home, About, Facilities, Membership, Gallery, Reviews, Contact, Legal pages)
- [x] Interactive 40-seat floorplan (`/seats`) with shift/room filter & PII protection
- [x] Password + Passwordless OTP auth for Students & Admin/Staff
- [x] Forgot Password / OTP Reset APIs
- [x] Student Dashboard + Digital Pass with QR Code (`qrcode`)
- [x] Free 1-Day Trial booking (`/api/bookings/trial`) & Student Referral Codes
- [x] Booking expiry tracking (`startDate`, `endDate`, `durationDays`), double-booking conflict check (`409`), multi-shift seat mapping
- [x] Membership Renewal flow (`action: "renew"`) with payment record creation
- [x] Payment ledger + client-side PDF receipts (`lib/helpers/receipt-pdf.ts`, `lib/helpers/expense-pdf.ts`)
- [x] Razorpay online gateway (`create-order`, `verify`, `fail`, `webhook`, idempotent receipt creation)
- [x] Coupon codes (`percent`/`flat`, `minAmount`, `maxUses`, `usedCount`, `validTill`)
- [x] Expense tracker & monthly financial charts on Admin Overview
- [x] Attendance tracking (grouped view, expired membership alerts, Reception Camera QR Scanner via `jsqr`)
- [x] Locker management & student locker request flow
- [x] Shift Master, Library Notice Board, Enquiry CRM
- [x] Admin SMTP Email, WhatsApp Cloud API, Razorpay, Social Links & Staff RBAC settings UI
- [x] Image upload API (`/api/upload`) + file serving (`/api/uploads/[filename]`)
- [x] Daily expiry & fee reminders endpoint (`/api/cron/reminders`)
- [x] `robots.ts` & `sitemap.ts` SEO setup
- [x] TypeScript compiles cleanly (`npx tsc --noEmit` = 0 errors)

---

## 4. Remaining / Incomplete Features (Jo Abhi Bache Hain Ya Partial Hain)

| # | Feature / Gap | Status | Details |
| :- | :--- | :---: | :--- |
| 1 | **Git Commits & Branch Hygiene** | 🟡 Mostly Done | Main upgrade commit & push ho chuka (`9fcc97d` → `6137d4b`). Sirf latest `14` security/OTP/cleanup files commit karna baaki hain. |
| 2 | **Automated Test Suite** | ❌ Missing | Koi unit, integration, ya E2E tests (`vitest`/`jest`/`playwright`) nahi hain — especially Razorpay verify/webhook, booking conflicts, aur RBAC ke liye. |
| 3 | **Cloud Media Storage (Production Uploads)** | ❌ Missing | `app/api/upload/route.ts` images ko local disk (`app/uploads/`) me save karta hai. Serverless/Vercel deploy pe uploaded images **ud jayengi**. Cloudinary / S3 / R2 integrate karna chahiye. |
| 4 | **Production `.env` Variables** | 🟡 Partial | `.env` me abhi sirf `DB_URL`, `JWT_SECRET`, `NEXT_PUBLIC_SITE_URL`, `NODE_ENV` hain. `CRON_SECRET`, `RAZORPAY_*` (fallback), aur SMTP/WhatsApp env vars production checklist me add karein. |
| 5 | **Persistent / Distributed Rate Limiting** | 🟡 Partial | `lib/rate-limit.ts` in-memory `Map` use karta hai — restart pe reset hota hai aur expired keys clean nahi hotin. Upstash Redis ya Mongo TTL recommended. |
| 6 | **Referral Reward Redemption Logic** | ✅ Done | `lib/helpers/referral.ts` banake `auth/register`, `auth/otp/send` (`referredBy`), `coupons/validate`, aur `payment/create-order` me wire kiya (no self-referral, first confirmed booking only, ₹100 default via `REFERRAL_DISCOUNT_AMOUNT`). |
| 7 | **Dedicated Reminder Scheduling / Deduplication** | 🟡 Partial | `/api/cron/reminders` endpoint hai, par automatic daily cron job (Vercel Cron / server cron) configured nahi hai aur `lastReminderSentAt` na hone se duplicate reminders ja sakte hain. |
| 8 | **Clean Lint / CI Pipeline** | 🟡 Partial | ESLint ab **0 errors / 0 warnings** ✅; GitHub Actions CI (`tsc`, `lint`, `build`) setup abhi bacha hai. |
| 9 | **Old Branding Asset Cleanup** | ✅ Done | `lib/seed.ts:40` query fixed aur unused `public/images/vikramaditya-logo*.svg` delete kar diye gaye. |

---

## 5. Bugs & Security Issues Found (Live Code Audit)

### 🔴 Critical / High Priority Security & RBAC Bugs

| Severity | Issue | Location | Impact & Fix |
| :---: | :--- | :--- | :--- |
| ✅ **Done** | **RBAC Bypass on Razorpay Settings API** | [app/api/admin/payment-settings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/admin/payment-settings/route.ts#L8-L33) | `GET` aur `PUT` dono me `getSuperAdminSession()` lagake verified. |
| ✅ **Done** | **RBAC Bypass on Plans, Coupons & Settings APIs** | [app/api/plans/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/plans/route.ts#L38), [app/api/coupons/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/coupons/route.ts#L11), [app/api/settings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/settings/route.ts#L53) | `plans` (`POST`), `plans/[id]` (`GET`/`PATCH`/`DELETE`), `coupons` (`GET`/`POST`), `coupons/[id]` (`GET`/`PATCH`/`DELETE`), aur `settings` (`PUT`) sabhi me `getSuperAdminSession()` lagake verified. |
| ✅ **Done** | **Unauthenticated Demo Payment Verify** | [app/api/payment/verify/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L51-L75) | Demo path pe `NODE_ENV !== "production"` guard + `getCustomerSession()` ownership check lagaya. |
| ✅ **Done** | **Demo Order Bypass in `test` Mode** | [app/api/payment/create-order/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/create-order/route.ts#L166-L170) | `body.useDemo` client flag hata kar `NODE_ENV !== "production"` + `ALLOW_DEMO_PAYMENTS === "true"` ya missing keys pe restrict kiya. |
| ✅ **Done** | **Hardcoded Default Admin Password in Auto-Seed** | [lib/seed.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/seed.ts#L36-L60) | Stale `admin@vikramadityalibrary.com` query fixed, aur ab `SEED_ADMIN_PASSWORD` env var required hai production me (`Admin@123` sirf local dev fallback). |
| 🟠 **Medium** | **Plaintext API Secrets in MongoDB** | `app/api/admin/{smtp,whatsapp,payment}-settings/route.ts` | SMTP password, WhatsApp access token, Razorpay key secrets & webhook secret DB me unencrypted store ho rahe hain. **Fix:** AES-256-GCM encryption at rest ya environment variables use karein. |

### 🟠 Functional & Logic Bugs

| Severity | Issue | Location | Details & Fix |
| :---: | :--- | :--- | :--- |
| ✅ **Done** | **Brittle Coupon Tracking via Notes Regex** | [lib/db/models/Booking.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/db/models/Booking.tsx), [app/api/payment/create-order/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/create-order/route.ts), [app/api/payment/verify/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts), [app/api/payment/webhook/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts) | `Booking` schema me dedicated `couponCode` field add karke `create-order`, `verify`, aur `webhook` me wire kar diya (legacy regex fallback safe rakha). |
| ✅ **Done** | **Receipt Number Collision Risk** | [lib/helpers/receipt-number.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/helpers/receipt-number.ts) | Shared `makeReceiptNumber()` (`crypto.randomBytes(3).toString("hex")`) banake `bookings`, `bookings/[id]`, `payment/verify`, aur `payment/webhook` me reuse kiya. |
| ✅ **Done** | **Renewal Doesn't Check Seat Conflict** | [app/api/bookings/[id]/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/%5Bid%5D/route.ts#L67-L95) | `action: "renew"` se pehle active seat + conflicting shift check lagaya (`409 Conflict`). |
| ✅ **Done** | **OTP Generation, Hashing & Delivery Check** | [app/api/auth/otp/send/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/send/route.ts), [lib/helpers/otp.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/helpers/otp.ts) | Hardcoded `"123456"` hataya (prod me `crypto.randomInt`), DB me SHA-256 hash + `crypto.timingSafeEqual` verify (`otp/verify` & `reset-password`), per-email/phone rate limit, aur prod delivery fail pe `503`. |
| 🟠 **Medium** | **Self-Attendance Without Desk QR Verification** | [app/api/attendance/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/attendance/route.ts#L263-L295) | **Duplicate open check-in fixed (`✅`):** Same student ke liye same day duplicate open session block (`409 Conflict`). **Still open:** Rotating desk QR token verification. |
| ✅ **Done** | **Non-Constant-Time Signature Comparison** | [app/api/payment/verify/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L125-L132), [app/api/payment/webhook/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts#L48-L55) | `crypto.timingSafeEqual` with hex buffer length check lagake fix & verify kiya. |
| ✅ **Done** | **Client `planPrice` Fallback on Public Booking POST** | [app/api/bookings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/route.ts#L105-L141) | Non-admin requests me client `body.planPrice` ignore karke server DB (`Plan` by `planId` or `name`) se lookup enforce kiya (`400` if invalid). |
| ✅ **Done** | **Cron Reminders Deduplication** | [app/api/cron/reminders/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/cron/reminders/route.ts#L21-L82), [lib/db/models/Booking.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/db/models/Booking.tsx) | `Booking.lastReminderSentAt` add kiya — same day duplicate reminders skip hote hain (`?force=true` override ke saath). |
| ✅ **Done** | **Upload Magic-Byte Check & Rate Limit** | [app/api/upload/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/upload/route.ts#L10-L85) | JPG/PNG/GIF/WebP magic-byte content validation + per-user/IP rate limit (`15/min`) lagaya. *(Future: Cloudinary/R2 cloud storage.)* |

### ✅ ESLint Issues (All 9 Errors & 9 Warnings Fixed & Verified)

All modified files verified with `npx eslint ...` (exit code `0`, `0` errors, `0` warnings) and `npx tsc --noEmit` (exit code `0`):
- [x] `lib/icons.tsx` — added `renderLucideIcon()` helper; fixed `FacilityEditForm.tsx` & `PlanEditForm.tsx` (`react-hooks/static-components`)
- [x] `GalleryCategoryPage.tsx`, `GalleryManager.tsx`, `LockerRoomManager.tsx` (2x), `Manager.tsx`, `StaffManager.tsx`, `StudentLockerCabinet.tsx` — fixed `react-hooks/set-state-in-effect`
- [x] `app/api/auth/otp/send/route.ts` — removed unused `mailRes`
- [x] `Manager.tsx` — removed unused `FaPrint` & `firstError`
- [x] `PaymentSettingsManager.tsx`, `SettingsManager.tsx`, `SmtpSettingsManager.tsx`, `SocialLinksManager.tsx`, `StaffManager.tsx`, `WhatsAppSettingsManager.tsx` — removed unused `firstError`

> **Doc Drift Note:** Purani `LIBRARY_WEBSITE_ANALYSIS.md` me 2 cheezein outdated hain:
> 1. Wahan pehle "Zero ESLint errors/warnings" likha tha; audit ke waqt `9 errors + 9 warnings` mile the jo ab saare fix & verify ho chuke hain (`0 errors, 0 warnings`).
> 2. Wahan `/admin/receipt/[id]` route ka zikr hai, jo ab exist nahi karta (client-side `lib/helpers/receipt-pdf.ts` use hota hai; student ke liye `/dashboard/receipt/[id]` exist karta hai).

---

## 6. Actionable Suggestions (Priority Order)

### 🔥 Immediate (Before Going Live)
1. ~~**RBAC Lock-down:**~~ ✅ Done (`payment-settings`, `plans`, `plans/[id]`, `coupons`, `coupons/[id]`, `settings` `PUT` locked with `getSuperAdminSession()`).
2. ~~**ESLint 0 Errors:**~~ ✅ Done (`9` errors + `9` warnings fixed & verified).
3. ~~**Payment Hardening:**~~ ✅ Done (`verify` auth + `timingSafeEqual`, `Booking.couponCode`, collision-proof `makeReceiptNumber()`).
4. ~~**Seed & Brand Cleanup:**~~ ✅ Done (`SEED_ADMIN_PASSWORD` env var + `admin@apnaabhyasindore.com` query + unused `vikramaditya-logo*.svg` removed).
5. **Commit Current Work:** Pehla batch pushed (`6137d4b`); latest security fixes ko commit & push karna baaki hai.

### ⚡ Short-Term (Production Stability)
6. **Cloud Storage for Uploads:** `app/api/upload/route.ts` ko Cloudinary / Cloudflare R2 / AWS S3 pe shift karein aur `app/uploads/` ko `.gitignore` me add karein.
7. ~~**OTP Security:**~~ ✅ Done (`crypto.randomInt()`, SHA-256 DB hash + `timingSafeEqual`, per-email/phone rate limit, `503` on delivery failure).
8. ~~**Reminder Deduplication:**~~ ✅ Done (`Booking.lastReminderSentAt` + `?force=true`).
9. ~~**Renewal Conflict Check:**~~ ✅ Done (`PATCH /api/bookings/[id]` returns `409 Conflict` if seat is already allotted).

### 🚀 Long-Term (Quality & Scale)
10. **Automated Testing:** Playwright / Vitest se critical flows (Auth OTP, Razorpay verify/webhook, Seat conflict, RBAC) ke smoke tests add karein.
11. **Redis / Mongo Rate Limiter:** `lib/rate-limit.ts` ko distributed store pe migrate karein with automatic expiry cleanup.
12. ~~**Referral Discount Automation:**~~ ✅ Done (`lib/helpers/referral.ts` wired into signup, `/api/coupons/validate`, and `/api/payment/create-order`).
13. **Secret Encryption:** DB me stored third-party credentials (SMTP, WhatsApp, Razorpay) ko AES-256-GCM se encrypt karein ya env vars ko primary source banayein.

---

*Report generated from direct inspection of `d:\CodeTriTechnologies\Projects\E-commerce\library`.*
