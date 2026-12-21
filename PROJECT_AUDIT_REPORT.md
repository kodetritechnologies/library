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
| **Security & RBAC** | 🟠 Needs Fix | `4` Admin-only API routes me `staff` restriction missing hai + plaintext secrets DB me + hardcoded seed password |
| **Git Working Tree** | 🟡 Dirty | Sirf `1` commit (`88d22d0 first commit`); baaki **poora upgrade uncommitted** hai (`~49` modified/deleted + bahut saare untracked files) |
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
| 1 | **Git Commits & Branch Hygiene** | ❌ Pending | `first commit` ke baad poora project uncommitted hai. Deployment/rollback ke liye clean commits zaroori hain. |
| 2 | **Automated Test Suite** | ❌ Missing | Koi unit, integration, ya E2E tests (`vitest`/`jest`/`playwright`) nahi hain — especially Razorpay verify/webhook, booking conflicts, aur RBAC ke liye. |
| 3 | **Cloud Media Storage (Production Uploads)** | ❌ Missing | `app/api/upload/route.ts` images ko local disk (`app/uploads/`) me save karta hai. Serverless/Vercel deploy pe uploaded images **ud jayengi**. Cloudinary / S3 / R2 integrate karna chahiye. |
| 4 | **Production `.env` Variables** | 🟡 Partial | `.env` me abhi sirf `DB_URL`, `JWT_SECRET`, `NEXT_PUBLIC_SITE_URL`, `NODE_ENV` hain. `CRON_SECRET`, `RAZORPAY_*` (fallback), aur SMTP/WhatsApp env vars production checklist me add karein. |
| 5 | **Persistent / Distributed Rate Limiting** | 🟡 Partial | `lib/rate-limit.ts` in-memory `Map` use karta hai — restart pe reset hota hai aur expired keys clean nahi hotin. Upstash Redis ya Mongo TTL recommended. |
| 6 | **Referral Reward Redemption Logic** | 🟡 Partial | `Customer` model me `referralCode` / `referredBy` hai aur dashboard pe code dikhta hai, par **signup/checkout pe referral discount automatically apply** karne ka complete flow nahi dikha. |
| 7 | **Dedicated Reminder Scheduling / Deduplication** | 🟡 Partial | `/api/cron/reminders` endpoint hai, par automatic daily cron job (Vercel Cron / server cron) configured nahi hai aur `lastReminderSentAt` na hone se duplicate reminders ja sakte hain. |
| 8 | **Clean Lint / CI Pipeline** | 🟡 Partial | ESLint ab **0 errors / 0 warnings** ✅; GitHub Actions CI (`tsc`, `lint`, `build`) setup abhi bacha hai. |
| 9 | **Old Branding Asset Cleanup** | 🟡 Partial | `lib/seed.ts:40` ka purana `vikramadityalibrary.com` query fix ho gaya ✅; `public/images/vikramaditya-logo*.svg` review/cleanup abhi bacha hai. |

---

## 5. Bugs & Security Issues Found (Live Code Audit)

### 🔴 Critical / High Priority Security & RBAC Bugs

| Severity | Issue | Location | Impact & Fix |
| :---: | :--- | :--- | :--- |
| 🔴 **High** | **RBAC Bypass on Razorpay Settings API** | [app/api/admin/payment-settings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/admin/payment-settings/route.ts#L8-L33) | UI me `payment-settings` Admin-only hai, par API me `getAdminSession()` laga hai (not `getSuperAdminSession()`). Koi bhi `staff` / receptionist Razorpay config read/overwrite kar sakta hai! **Fix:** `getSuperAdminSession()` use karein. |
| 🔴 **High** | **RBAC Bypass on Plans, Coupons & Settings APIs** | [app/api/plans/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/plans/route.ts#L38), [app/api/coupons/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/coupons/route.ts#L11), [app/api/settings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/settings/route.ts#L53) | Ye 3 sections UI me `ADMIN_ONLY_SECTIONS` hain, par backend APIs `getAdminSession()` check karti hain — `staff` account direct API call se plans, coupons, settings badal sakta hai. **Fix:** `getSuperAdminSession()` lagayein. |
| 🔴 **High** | **Unauthenticated Demo Payment Verify** | [app/api/payment/verify/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L17-L95) | `POST /api/payment/verify` me auth check nahi hai. Live mode me HMAC protect karta hai, par non-live/test mode me `isDemo: true` ke saath koi bhi `dbBookingId` jaanne wala order ko paid mark kar sakta hai. **Fix:** Session check lagayein + strict `NODE_ENV !== "production"` guard lagayein. |
| 🟠 **Medium** | **Demo Order Bypass in `test` Mode** | [app/api/payment/create-order/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/create-order/route.ts#L165-L166) | `!isLive && Boolean(body.useDemo)` hone par koi bhi user `useDemo: true` bhej kar free booking confirm kar sakta hai (jab tak `NODE_ENV === "production"` na ho). **Fix:** Demo mode ko explicit server env flag (`ALLOW_DEMO_PAYMENTS=true`) se gate karein. |
| 🟠 **Medium** | **Hardcoded Default Admin Password in Auto-Seed** | [lib/seed.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/seed.ts#L36-L51) | **Stale email query fixed (`✅`):** `admin@vikramadityalibrary.com` → `admin@apnaabhyasindore.com`. **Still open:** `Admin@123` default password hardcoded hai aur auto-seed public routes pe chalta hai. |
| 🟠 **Medium** | **Plaintext API Secrets in MongoDB** | `app/api/admin/{smtp,whatsapp,payment}-settings/route.ts` | SMTP password, WhatsApp access token, Razorpay key secrets & webhook secret DB me unencrypted store ho rahe hain. **Fix:** AES-256-GCM encryption at rest ya environment variables use karein. |

### 🟠 Functional & Logic Bugs

| Severity | Issue | Location | Details & Fix |
| :---: | :--- | :--- | :--- |
| 🟠 **Medium** | **Brittle Coupon Tracking via Notes Regex** | [app/api/payment/verify/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L172), [app/api/payment/webhook/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts#L112) | `booking.notes.match(/Coupon:\s*([A-Z0-9_-]+)/i)` se coupon usage increment hota hai. User agar notes me khud `Coupon: XYZ` likh de to galat `usedCount` badh jayega. **Fix:** `Booking` schema me dedicated `couponCode` field rakhein. |
| 🟠 **Medium** | **Receipt Number Collision Risk** | `bookings/route.ts`, `bookings/[id]/route.ts`, `payment/verify/route.ts`, `payment/webhook/route.ts` | `makeReceiptNumber()` 4-digit `Math.random()` (`AAI-YYYYMMDD-XXXX`) use karta hai, aur `Payment.receiptNumber` unique hai — collision pe payment record fail ho sakta hai. **Fix:** Atomic counter ya `crypto.randomBytes(3)` / timestamp suffix use karein. |
| 🟠 **Medium** | **Renewal Doesn't Check Seat Conflict** | [app/api/bookings/[id]/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/%5Bid%5D/route.ts#L67-L119) | `action: "renew"` karte waqt check nahi hota ki extended period me same seat kisi aur ko allotted to nahi hai. |
| 🟠 **Medium** | **OTP Generation & Silent Failure** | [app/api/auth/otp/send/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/auth/otp/send/route.ts#L49-L170) | **`crypto.randomInt()` fixed (`✅`):** `otp/send` aur `forgot-password` dono me `Math.random()` replace karke `crypto.randomInt(100000, 1000000)` lagaya + unused `mailRes` hataya. **Still open:** OTP DB hashing, per-phone/email rate limit, aur silent delivery failure handling. |
| 🟠 **Medium** | **Self-Attendance Without Desk QR Verification** | [app/api/attendance/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/attendance/route.ts#L238-L299) | Logged-in student ghar baithe `POST /api/attendance` call karke present mark kar sakta hai; duplicate open check-in check bhi nahi hai. **Fix:** Rotating desk QR token verify karein & duplicate open session block karein. |
| ✅ **Done** | **Non-Constant-Time Signature Comparison** | [app/api/payment/verify/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/verify/route.ts#L125-L132), [app/api/payment/webhook/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/payment/webhook/route.ts#L48-L55) | `crypto.timingSafeEqual` with hex buffer length check lagake fix & verify kiya. |
| 🟡 **Low** | **Client `planPrice` Fallback on Public Booking POST** | [app/api/bookings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/route.ts#L112-L130) | Agar `planId` missing ho to `body.planPrice` directly accept hota hai (though non-admin status `"new"` hi rehta hai). `planId` required ya server lookup enforce karein. |
| 🟡 **Low** | **Side-Effecting GET on Cron Reminders + No Dedup** | [app/api/cron/reminders/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/cron/reminders/route.ts#L96-L98) | `GET` directly `POST` ko call karta hai, aur reminder deduplication (`lastReminderSentAt`) nahi hai — double trigger pe duplicate WhatsApp/Email jayenge. |
| 🟡 **Low** | **Upload Route Trusts Client MIME Type & Allows Any Customer** | [app/api/upload/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/upload/route.ts#L20-L43) | Sirf `file.type` check hota hai (no magic-byte verification) aur koi bhi customer bina rate limit 5 MB upload kar sakta hai. |

### ✅ ESLint Issues (All 9 Errors & 9 Warnings Fixed & Verified)

All modified files verified with `npx eslint ...` (exit code `0`, `0` errors, `0` warnings) and `npx tsc --noEmit` (exit code `0`):
- [x] `lib/icons.tsx` — added `renderLucideIcon()` helper; fixed `FacilityEditForm.tsx` & `PlanEditForm.tsx` (`react-hooks/static-components`)
- [x] `GalleryCategoryPage.tsx`, `GalleryManager.tsx`, `LockerRoomManager.tsx` (2x), `Manager.tsx`, `StaffManager.tsx`, `StudentLockerCabinet.tsx` — fixed `react-hooks/set-state-in-effect`
- [x] `app/api/auth/otp/send/route.ts` — removed unused `mailRes`
- [x] `Manager.tsx` — removed unused `FaPrint` & `firstError`
- [x] `PaymentSettingsManager.tsx`, `SettingsManager.tsx`, `SmtpSettingsManager.tsx`, `SocialLinksManager.tsx`, `StaffManager.tsx`, `WhatsAppSettingsManager.tsx` — removed unused `firstError`

> **Doc Drift Note:** Purani `LIBRARY_WEBSITE_ANALYSIS.md` me 2 cheezein outdated hain:
> 1. Wahan "Zero ESLint errors/warnings" likha hai, par abhi `9 errors + 9 warnings` hain.
> 2. Wahan `/admin/receipt/[id]` route ka zikr hai, jo ab exist nahi karta (client-side `lib/helpers/receipt-pdf.ts` use hota hai; student ke liye `/dashboard/receipt/[id]` exist karta hai).

---

## 6. Actionable Suggestions (Priority Order)

### 🔥 Immediate (Before Going Live)
1. **RBAC Lock-down:** `payment-settings`, `plans`, `coupons`, aur `settings` APIs me `getSuperAdminSession()` lagayein (plus unke `[id]` routes bhi double-check karein).
2. **ESLint 0 Errors:** `FacilityEditForm` / `PlanEditForm` me icon component ko render se bahar resolve karein, aur 6 components me `set-state-in-effect` warnings/errors clean karein. Unused imports (`firstError`, `mailRes`, `FaPrint`) hata dein.
3. **Payment Hardening:**
   - `POST /api/payment/verify` me auth check + `timingSafeEqual` lagayein.
   - `Booking` schema me proper `couponCode` field add karein (notes regex hatayein).
   - `makeReceiptNumber()` ko collision-proof banayein (e.g., `lib/helpers/receipt-number.ts` shared helper).
4. **Seed & Brand Cleanup:** `lib/seed.ts` me hardcoded `Admin@123` aur `admin@vikramadityalibrary.com` query fix karein; unused `vikramaditya-logo*.svg` review/remove karein.
5. **Commit Current Work:** Logical feature commits me saare uncommitted changes save karein taaki rollback safe rahe.

### ⚡ Short-Term (Production Stability)
6. **Cloud Storage for Uploads:** `app/api/upload/route.ts` ko Cloudinary / Cloudflare R2 / AWS S3 pe shift karein aur `app/uploads/` ko `.gitignore` me add karein.
7. **OTP Security:** `crypto.randomInt()` use karein, OTP hash karke store karein, per-phone/email rate limit lagayein, aur provider fail hone pe honest error message bhejein.
8. **Reminder Deduplication:** `Booking` me `lastReminderSentAt` field add karein aur daily cron configure karein.
9. **Renewal Conflict Check:** `PATCH /api/bookings/[id]` (`action: "renew"`) me overlapping booking conflict check add karein.

### 🚀 Long-Term (Quality & Scale)
10. **Automated Testing:** Playwright / Vitest se critical flows (Auth OTP, Razorpay verify/webhook, Seat conflict, RBAC) ke smoke tests add karein.
11. **Redis / Mongo Rate Limiter:** `lib/rate-limit.ts` ko distributed store pe migrate karein with automatic expiry cleanup.
12. **Referral Discount Automation:** `referredBy` code ko checkout/registration me actual ₹/percent discount ke saath wire karein.
13. **Secret Encryption:** DB me stored third-party credentials (SMTP, WhatsApp, Razorpay) ko AES-256-GCM se encrypt karein ya env vars ko primary source banayein.

---

*Report generated from direct inspection of `d:\CodeTriTechnologies\Projects\E-commerce\library`.*
