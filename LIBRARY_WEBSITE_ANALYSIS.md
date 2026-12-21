# 📚 Apna Abhyas Indore — Complete Website Analysis & Feature Roadmap

> **Objective:** Puri website (Public site, Student Dashboard, Admin Panel, APIs, aur Database Models) ka deep analysis — ki abhi kya-kya hai, ek professional Self-Study Library / Reading Room website me kya hona chahiye, kya **missing** hai, kaunse **bugs / security issues** hain, aur kya **improve** karne se **library owner ka time bachega, revenue badhega, aur daily operations easy honge**.

---

## 1. Tech Stack & Project Overview

- **Framework:** Next.js `16.5.0` (App Router) + React `19.3.1` + TypeScript
- **Database:** MongoDB + Mongoose `9.13.6` (`mongoose-paginate-v2`)
- **Auth:** JWT (`jsonwebtoken` / `jose`) with HTTP-only cookies (`adminToken`, `customerToken`) + `bcryptjs`
- **Styling:** Tailwind CSS v4 + custom per-page CSS (`about.css`, `membership.css`, `contact.css`, `reviews.css`, `facilities.css`, `gallery.css`)
- **Pages:**
  - **Public Site (`app/(site)`):** Home (`/`), About, Facilities, Membership, Gallery, Reviews, Contact
  - **Student Dashboard (`app/dashboard`):** Overview, Bookings, Profile, Support
  - **Admin Panel (`app/admin`):** Login, Dashboard KPIs, Seats & Room Map, Bookings, Enquiries, Plans, Facilities, Gallery, Reviews, Customers
- **Database Models (`lib/db/models`):** `Admin`, `Booking`, `Contact`, `Customer`, `Facility`, `File`, `Gallery`, `Navigation`, `Plan`, `Seat`, `Setting`, `Testimonial`

---

## 2. Abhi Website Me Kya-Kya Hai? (Currently Implemented Features)

| Area | Implemented Features |
| :--- | :--- |
| **Public Website** | Hero, Stats, About, Facilities, Gallery, Dynamic Membership Plans grid, Approved Student Reviews with star filter & submission form, Contact form with Google Maps embed & WhatsApp links |
| **Auth** | Student Sign Up / Sign In modal (`AuthModal`), separate Admin Login (`/admin/login`), route protection via `proxy.ts` |
| **Student Dashboard** | Overview KPIs (total bookings, confirmed seats, support requests), New seat booking request form (with shift-wise available seat dropdown), Booking history + cancel option, Profile edit (name/phone), Support ticket submit & history |
| **Admin Panel** | KPI dashboard (available seats, new bookings, enquiries, members, pending reviews, active plans), Visual Seat & Room Map with single & **bulk seat creation**, room/shift filter, maintenance toggle, CRUD for Plans / Facilities / Gallery / Reviews, Booking status management (`new` / `confirmed` / `cancelled`), Enquiries & Customers table |

---

## 3. Standard Checklist: Ek Self-Study Library Website Me Kya Hona Chahiye?

Legend: `✅ Implemented` | `🟡 Partial / Basic` | `❌ Missing`

| # | Feature | Status | Notes |
| :- | :--- | :---: | :--- |
| 1 | Public Showcase (About, Facilities, Gallery, Contact, Maps) | ✅ | Achha UI aur complete structure |
| 2 | Membership Plans & Dynamic Pricing | 🟡 | Plans grid dynamic hai, but **Comparison Table & FAQ hardcoded** hain |
| 3 | Visual Seat & Room Map (Admin) | 🟡 | Single/bulk add hai, but **multi-shift conflict & expiry tracking missing** |
| 4 | Walk-in / Offline Booking Entry (Admin side) | ❌ | Admin panel se manually booking/member add nahi kar sakte |
| 5 | **Membership Expiry & Auto-Renewal Tracking** | ❌ | `Booking` me `endDate` / `expiryDate` hi nahi hai! |
| 6 | **Payments, Fees & Receipts (Online + Cash/UPI)** | ❌ | Koi Payment/Transaction model ya Razorpay/UPI flow nahi hai |
| 7 | **WhatsApp / Email / SMS Reminders & Alerts** | ❌ | Due fees, seat confirmation, expiry alerts missing |
| 8 | **Revenue, Pending Dues & Expense Dashboard** | ❌ | Library owner ko monthly income/profit nahi dikhta |
| 9 | **QR / Biometric Attendance & Entry Log** | ❌ | Kaun student kab aaya/gaya, absent kaun hai — koi tracking nahi |
| 10 | **Student KYC / ID Proof & Emergency Contact** | ❌ | Aadhaar/College ID upload, address, parent phone missing |
| 11 | **Shift & Time-Slot Master Management** | ❌ | Shifts hardcoded string me hain (`Morning (6 AM - 12 PM)`, etc.) |
| 12 | **Locker / Security Deposit Management** | ❌ | Deposit tracking, locker number, refund log missing |
| 13 | **Seat Transfer / Pause / Freeze Membership** | ❌ | Exam ke baad pause ya seat change ka proper flow nahi |
| 14 | **Live Seat Availability for Students (Visual Map)** | 🟡 | Dropdown hai, but student ko visual room layout nahi dikhta |
| 15 | **Forgot Password / OTP Reset** | ❌ | Schema me `otp`/`otpExpiresAt` hai, par flow/API implemented nahi |
| 16 | **Image Upload (Admin Media Manager)** | 🟡 | `File` model hai par Admin `Manager.tsx` me proper image upload/delete flow check/upgrade needed |
| 17 | **Export Reports (CSV / Excel / PDF)** | ❌ | Members list, fee collection, pending dues export nahi hota |
| 18 | **Dynamic Library Settings & Content** | ❌ | `Setting` model hai, par phone/address/timings/social links hardcoded hain |
| 19 | **SEO, LocalBusiness Schema & Analytics** | ❌ | Basic `<title>` hi hai; sitemap, robots.txt, OG tags, Google Analytics missing |
| 20 | **Security & Data Privacy** | 🔴 | Kuch critical leaks aur missing validations hain (Section 5 dekhein) |

---

## 4. Missing Features — Library Owner Ki Real Problems Jo Solve Hongi

### 🔴 Priority 1: Revenue & Daily Operations (Must-Have)

#### 1. Membership Expiry Date & Auto-Release Tracking
- **Problem:** Abhi `Booking` model (`lib/db/models/Booking.tsx`) me sirf `startDate` hai — `endDate` ya `durationDays` **nahi hai**. Ek baar seat `confirmed` hui toh wo **hamesha occupied** dikhti rehti hai jab tak owner manually cancel na kare!
- **Solution:**
  - `Booking` me `endDate`, `planDurationDays`, `renewalCount`, `parentBookingId` add karein.
  - Admin Dashboard pe **"Expiring Today"**, **"Expiring in 3 Days"**, aur **"Expired (Unpaid)"** ke alag cards aur quick filter hon.
  - One-click **Renew Membership** button (same seat retain karke next 30/90/180/365 days extend kare).

#### 2. Fee Collection, Payment Modes & Due Tracking (`Payment` Model)
- **Problem:** Owner ka sabse bada headache hai — *"Kis student ne kitni fees di? Cash di ya UPI? Kiski fees pending hai? Kiska discount diya?"* Abhi iska koi record nahi hai.
- **Solution:**
  - Naya `Payment` model: `bookingId`, `customerId`, `amount`, `discount`, `securityDeposit`, `paymentMode` (`Cash` / `UPI` / `Online` / `Bank`), `transactionRef`, `status` (`paid` / `partial` / `pending` / `refunded`), `paidAt`, `collectedBy`.
  - **Auto Receipt Generation (PDF / WhatsApp shareable)** with Library Logo, Student Name, Seat No., Shift, Validity dates & Amount.
  - Optional: **Razorpay / PhonePe** online payment integration taaki student ghar baithe seat book aur renew kar sake.

#### 3. Admin Side "Add Walk-in Member & Booking"
- **Problem:** India me 70–80% students direct library walk-in karke ya call/WhatsApp pe admission lete hain. Abhi `components/admin/Manager.tsx` me line 118 pe `canCreate = ["plans", "facilities", "gallery", "reviews"]` hai — admin manually booking ya customer **create hi nahi kar sakta**!
- **Solution:**
  - Admin ke liye **"+ Quick Admission"** button (Ek hi form me: Student details + Plan + Shift + Seat picker + Start/End date + Fee Paid/Pending + Cash/UPI mode).
  - Isse register/copy maintain karne ki zaroorat khatam ho jayegi.

#### 4. Automated WhatsApp / Email Reminders
- **Problem:** Har mahine 100–300 students ko manually call/message karna ki *"Bhaiya fees due hai"* bahut time-consuming hai.
- **Solution:**
  - Seat confirmation message, Fee receipt, **3 days before expiry** reminder, **Due/Overdue** reminder, aur holiday/notice broadcast.
  - Start me simple **"Send WhatsApp Reminder"** button (pre-filled `https://wa.me/...` link with student name, seat, expiry, amount) — **zero API cost!** Baad me WhatsApp Business API se automate kar sakte hain.

#### 5. Financial Reports & Expense Tracker
- **Problem:** Seat occupancy pata hai, par **Monthly Revenue vs Expenses** (Rent, Electricity bill, Wi-Fi, AC maintenance, Cleaning, Staff salary) nahi dikhta.
- **Solution:**
  - Simple `Expense` model (`category`, `amount`, `date`, `note`).
  - Admin Reports page: Monthly Collection, Pending Dues Total, Net Profit, Occupancy % by Shift, aur **Excel/CSV Export**.

---

### 🟡 Priority 2: Security, Discipline & Student Experience

#### 6. Shift Master & Multi-Shift Seat Mapping
- **Problem:** Shifts abhi hardcoded strings hain (`Morning (6 AM - 12 PM)`, etc.). Aur ek hi seat Morning me Rahul ko aur Evening me Priya ko allot ho toh `SeatRoomManager` me sirf **ek** student dikhta hai!
- **Solution:**
  - Alag `Shift` model (admin custom timings, shift name, price multiplier set kar sake — e.g., Full Day, Morning, Afternoon, Evening, Night).
  - Seat card pe har shift ka dot/badge dikhe (`M` / `A` / `E` / `N`) taaki pata chale seat kab free hai aur kab occupied.

#### 7. Student KYC / ID Verification & Emergency Info
- **Problem:** 24x7 study hall me safety & compliance ke liye student ka ID proof (Aadhaar/College ID), photo, address, exam preparing for, aur parent/emergency contact zaroori hota hai.
- **Solution:**
  - `Customer` model me `photo`, `idType`, `idNumber`, `idProofUrl`, `address`, `emergencyContact`, `examTarget` (MPPSC, UPSC, SSC, NEET, CA, etc.) add karein.

#### 8. QR Code Attendance / Entry-Exit Log
- **Problem:** Owner ko pata nahi chalta ki kaun student regular aa raha hai, kaun 15 din se gayab hai, ya expired membership ke baad bhi library me baith raha hai.
- **Solution:**
  - Har student ke dashboard me ek **Digital Membership Card (with QR Code)**.
  - Reception pe mobile/tablet se QR scan karke check-in/check-out (expired membership pe red alert!).

#### 9. Locker, Security Deposit & Seat Change / Pause Flow
- **Problem:** Key/locker deposit track nahi hota; students exam ke baad 10 din freeze/pause ya window seat pe transfer maangte hain.
- **Solution:**
  - `Locker` tracking (locker no., assigned student, deposit paid/refunded).
  - Admin button: **Transfer Seat** (old seat auto-free, new seat assign) & **Pause/Extend Membership** (e.g., +7 days).

#### 10. Visual Seat Picker for Students + Notice Board
- Student Dashboard (`/dashboard/bookings`) me dropdown ki jagah **interactive visual seat map** dikhe (Available = Green, Booked = Red, Premium = Gold) — sirf availability dikhe, dusre student ka naam/email nahi!
- Library **Notice Board / Announcements** (e.g., "Library closed on Holi", "High-speed Wi-Fi password updated", "Silent Zone rules").

---

### 🟢 Priority 3: Growth, Marketing & Automation

- **Enquiry / Lead CRM Follow-up:** Enquiries me `followUpDate`, `assignedTo`, `callNotes`, aur `trialScheduled` status add karein — aur ek click me **"Convert Enquiry to Booking"**.
- **Free Trial / Demo Day Booking:** Naye students ko convert karne ke liye "Book 1-Day Free Trial" option.
- **Referral Program:** "Refer a Friend, Get ₹100 Off" — unique referral code per student.
- **Offer / Coupon Codes:** Festival offers ya Quarterly/Yearly plan discounts (e.g., `3MONTH10`).
- **Role-Based Staff Accounts:** Receptionist / Manager ke liye alag login jo seats, attendance, aur fee entry kar sake, par finance reports ya delete access na ho.
- **Multi-Branch Support (Future):** Agar owner Indore me 2nd branch khole toh `branchId` support helpful hoga.

---

## 5. Critical Bugs & Security Issues Found in Code

Analysis ke dauran codebase me kuch **real bugs aur security risks** mile hain jinko **sabse pehle fix** karna chahiye:

| Severity | Issue | Location | Fix Recommendation |
| :---: | :--- | :--- | :--- |
| 🔴 **Critical** | **PII Privacy Leak:** `GET /api/seats` bina auth check ke har occupied seat ke student ka `customerName` aur `customerEmail` public return kar raha hai! | [app/api/seats/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/seats/route.ts#L15-L89) | Non-admin requests ke liye sirf `{ occupied: boolean }` bhejein; student ka naam/email sirf `admin` session ko dikhayein. |
| 🔴 **Critical** | **Public Testimonials Email Leak & Pending/Rejected Exposure:** `GET /api/testimonials` me koi auth check nahi hai — bina `?status=approved` ke pending/rejected reviews aur sabhi reviewers ke `email` expose ho jate hain. | [app/api/testimonials/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/testimonials/route.ts#L9-L39) | Non-admin ko sirf `status: "approved"` aur `-email` select karke return karein. |
| 🔴 **Critical** | **Hardcoded JWT Secret Fallback:** `process.env.JWT_SECRET \|\| "apna_abhyas_indore_dev_secret_key"` dono files me hai. Agar env missing hua toh koi bhi admin JWT forge kar sakta hai! | [lib/jwt.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/jwt.ts#L3), [proxy.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/proxy.ts#L4-L5) | Production me fallback hata ke throw error karein agar `JWT_SECRET` set nahi hai. |
| 🟠 **High** | **No Double-Booking Check:** `POST /api/bookings` aur `PATCH /api/bookings/[id]` (confirm karte waqt) check hi nahi karte ki same `seatNumber` + conflicting `shift` already kisi aur ko allotted hai ya nahi! | [app/api/bookings/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/route.ts#L56-L119), [app/api/bookings/[id]/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/%5Bid%5D/route.ts#L6-L46) | Confirm/create se pehle DB me conflict check lagayein (`409 Conflict`). |
| 🟠 **High** | **Multi-Shift Overwrite Bug:** `bookingBySeat.set(seatNumber, ...)` Map me sirf 1 booking rakhta hai — agar ek seat pe Morning + Evening 2 students hain, toh ek ka record chhup jata hai! | [app/api/seats/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/seats/route.ts#L40-L65) | `Map<string, BookingInfo[]>` use karein taaki ek seat ke saare shift bookings dikhein. |
| 🟠 **High** | **Customer Can Edit Confirmed Booking:** Customer PATCH route me `shift`, `seatNumber`, `notes` update allowed hai — even when status is `confirmed`! | [app/api/bookings/[id]/route.ts](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/api/bookings/%5Bid%5D/route.ts#L22-L39) | Customer ko sirf `status: "new"` pe cancel karne dein; confirmed booking edit sirf admin kare. |
| 🟡 **Medium** | **Admin Occupancy KPI Calculation Bug:** Dashboard `occupiedSeats` ko total confirmed bookings count se nikalta hai (`repo.count("bookings", { status: "confirmed" })`), jo multi-shift sharing me total seats se zyada ho sakta hai. | [app/admin/(panel)/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/admin/%28panel%29/page.tsx#L41-L54) | Distinct occupied `seatNumber` count karein ya shift-wise occupancy % dikhayein. |
| 🟡 **Medium** | **No Forgot Password Flow:** `Admin` aur `Customer` schemas me `otp` & `otpExpiresAt` hain, par koi OTP reset API ya UI nahi hai. | [lib/db/models/Customer.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/db/models/Customer.tsx#L11-L12), [lib/db/models/Admin.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/lib/db/models/Admin.tsx#L11-L12) | Email/WhatsApp OTP password reset flow complete karein. |
| 🟡 **Medium** | **No Rate Limiting / Spam Protection:** Public POST routes (`/api/contact`, `/api/bookings`, `/api/testimonials`) pe koi captcha/rate-limit nahi hai. | `app/api/contact/route.ts`, `app/api/bookings/route.ts`, `app/api/testimonials/route.ts` | Basic IP rate-limiting & server-side email/phone validation add karein. |

---

## 6. UI/UX, Hardcoded Data & SEO Improvements

Code review me ye chhoti par important inconsistencies mili hain jo website ki professionalism aur accuracy improve karengi:

1. **Outdated Success Messages:**
   - [app/(site)/contact/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/%28site%29/contact/page.tsx#L253-L256): Still says *"Please connect the contact API to receive enquiries."* — jabki API connected hai!
   - [app/(site)/reviews/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/%28site%29/reviews/page.tsx#L328-L331): Still says *"Your review form has been submitted locally."* — jabki ye DB me save ho raha hai!
2. **Broken `?plan=` Pre-selection:**
   - [app/(site)/membership/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/%28site%29/membership/page.tsx#L202) link bhejta hai `/dashboard/bookings?plan=...`, par [app/dashboard/bookings/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/dashboard/bookings/page.tsx) is query param ko read hi nahi karta — user ko plan dubara select karna padta hai.
3. **Hardcoded Comparison Table & FAQs:**
   - [app/(site)/membership/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/%28site%29/membership/page.tsx#L56-L77) aur [lines 277-313](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/%28site%29/membership/page.tsx#L277-L313) me prices hardcoded hain (`₹600`, `₹900`, `₹1,200`, `₹1,500`). Agar admin `/admin/plans` me price update karega toh upar card badlega par neeche table/FAQ purana price hi dikhayega!
4. **Hardcoded Rating & Stats on Reviews Page:**
   - [app/(site)/reviews/page.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/app/%28site%29/reviews/page.tsx#L124-L176) me `4.8/5` aur `500+ Happy Students` hardcoded hain — inhe MongoDB se dynamic calculate karna chahiye.
5. **Footer Placeholder Links & Old Year:**
   - [components/SiteFooter.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/components/SiteFooter.tsx#L59-L73) me Instagram, YouTube, WhatsApp, Telegram links `href="#"` hain aur line 108 pe `© 2025` likha hai (current year 2026 dynamic `new Date().getFullYear()` hona chahiye).
6. **Header "Enquire Now" Button:**
   - [components/SiteHeader.tsx](file:///d:/CodeTriTechnologies/Projects/E-commerce/library/components/SiteHeader.tsx#L104-L113) me WhatsApp ka icon laga hai par click karne pe `/contact` khulta hai — isse direct WhatsApp chat ya quick booking open hona chahiye.
7. **Brand Naming Consistency:**
   - Code aur site pe **"Apna Abhyas Indore"** hai, jabki `public/images/` folder me `vikramaditya-logo.svg` aur `Vikramaditya Library ...` assets pade hain — unused reference assets cleanup karke branding consistent rakhein.
8. **Admin Settings Page Missing:**
   - Library phone number (`+91 731 123 4567`), email, address, WhatsApp number, social links, aur Google Map embed alag-alag files me hardcoded hain. `Setting` model already hai — uska Admin UI bana dene se owner sab kuch khud update kar payega.
9. **Local SEO Missing (`app/layout.tsx`):**
   - `OpenGraph` tags, `robots.txt`, `sitemap.xml`, aur **`LocalBusiness` / `Library` JSON-LD schema** (Bhawarkua, Indore keywords like *"best study library in Bhawarkua Indore"*, *"24x7 reading room Indore"*) add karein taaki Google Search & Maps pe ranking improve ho.

---

## 7. Recommended Implementation Roadmap

### Phase 1: Security Fixes + Core Bug Fixes (Completed & Verified ✅)
- [x] `GET /api/seats` aur `GET /api/testimonials` se PII leak fix kiya (Verified: `pii_leaks=0`, `email_leaks=0`, `non_approved=0`)
- [x] `JWT_SECRET` hardcoded production fallback remove kiya (`lib/jwt.ts`, `proxy.ts`)
- [x] `POST`/`PATCH` bookings me double-booking conflict check lagaya (`409 Conflict`)
- [x] Customer ko confirmed/cancelled booking modify karne se roka (`403 Forbidden`)
- [x] `Booking` me `endDate` / `durationDays` add kiya & `SeatRoomManager` me multi-shift array support + `M`/`A`/`E`/`FD` badges + WhatsApp link diya
- [x] Outdated success messages (`contact`, `reviews`), footer social links + dynamic year, header WhatsApp button, dynamic membership comparison table/FAQs, dynamic reviews average rating, aur `?plan=` pre-selection fix kiye
- [x] Admin Dashboard occupancy KPI ko distinct active seats se accurate kiya

### Phase 2: Library Owner Business Essentials (Completed & Verified ✅)
- [x] **`Payment` model** & `/api/payments` CRUD (Cash / UPI / Online / Bank, partial dues, discount, security deposit, receipt number)
- [x] **Admin Walk-in Quick Admission Form** (ek step me Member + Plan + Shift + Seat + Duration + Payment)
- [x] **Expiring Soon (3d) / Expired Dashboard** + Filter tabs + One-click **Renew Membership (+30d)**
- [x] **One-click WhatsApp Reminder** (`wa.me` deep links) on Bookings & Seat Inspector
- [x] **Expense Tracker** (`Expense` model & `/api/expenses`) + Revenue, Pending Dues & Net Profit KPI cards + **CSV Export** on all admin tables
- [x] **Shareable PDF Fee Receipt** (`/admin/receipt/[id]` with Print/Save PDF + WhatsApp share link)
- [x] **Admin Settings Page** (`/admin/settings` + `/api/settings` for phone, WhatsApp, email, address, timings & social links)
- [x] **Zero ESLint errors/warnings** across the entire codebase (`npm run lint`, `tsc --noEmit`, `npm run build` all pass)

### Phase 3: Growth & Automation
- [x] **Student KYC** (`examTarget`, `idType`, `idNumber`, `address`, `emergencyContact` in Profile & Admin Customers)
- [x] **Daily Attendance / Check-In & Out Log** (`/admin/attendance` + `/api/attendance` with expired-membership alert) & **Digital Membership Pass** (`/dashboard`)
- [x] **Interactive Visual Seat Picker** for students (`/dashboard/bookings`, privacy-safe)
- [x] **Shift Master** (`/admin/shifts` + `/api/shifts`) & **Locker Management** (`/admin/lockers` + `/api/lockers` with deposit tracking & release)
- [x] **Local SEO Schema, OpenGraph, `robots.txt` & `sitemap.xml`** (`app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts`)
- [x] **Razorpay** online payment gateway integration (`weddinginvitation` architecture: `PaymentConfig` model, `/api/payment/{config,create-order,verify,fail,webhook}`, `/api/admin/payment-settings`, `/admin/payment-settings` UI, student checkout + HMAC-SHA256 verification + auto seat confirmation & receipt creation)
- [x] **Notice Board / Library Announcements** (`Notice` model, `/api/notices`, `/admin/notices`, live on Student Dashboard `/dashboard`)
- [x] **Offer / Coupon Codes** (`Coupon` model, `/api/coupons`, `/api/coupons/validate`, `/admin/coupons`, live redemption inside Student Razorpay checkout)
- [x] **Convert Enquiry → Booking** (1-click button on `/admin/enquiries`)
- [x] **Forgot Password / OTP Reset APIs** (`/api/auth/forgot-password`, `/api/auth/reset-password` with 10-min OTP expiry)
- [x] **API Rate Limiting** (`lib/rate-limit.ts` applied on `/api/contact`, `/api/bookings`, `/api/testimonials`, `/api/auth/forgot-password`)
- [x] **Automated WhatsApp Business API integration ready** (`lib/whatsapp.ts` — configurable from `/admin/settings` DB or `.env`; automatic `wa.me` fallback active!)
- [x] **Passwordless OTP-Based Student Auth** (`/api/auth/otp/send`, `/api/auth/otp/verify`, updated `AuthModal.tsx` — 10-digit WhatsApp/Mobile or Email + 6-digit OTP verification)
- [x] **Dedicated Public 40-Seat Interactive Floorplan Page** (`/seats` — photorealistic 3D double-sided top-down layout, custom hero banner, luxury maroon/gold Selected Seat card, `?seat=&shift=&date=` booking pre-fill)
- [x] **Dynamic DB Settings on Frontend** (`SiteHeader.tsx` & `SiteFooter.tsx` read live phone/WhatsApp/address/timings/social links from MongoDB)
- [x] **Razorpay Live KYC Legal Pages** (`/privacy`, `/terms`, `/refund-policy` + added to Footer & `sitemap.xml`)
- [x] **Student Receipt Download** (`/dashboard/receipt/[id]` + `Receipt` button on paid bookings in `/dashboard/bookings`)
- [x] **Admin SMTP Email Settings & Email OTP Delivery** (`lib/email.ts`, `/api/admin/smtp-settings` with Save + Test Email, DB-stored config in `/admin/settings` with `.env` fallback, wired into `/api/auth/otp/send` and `/api/auth/forgot-password`)
- [x] **Image Upload API & Admin Gallery Uploader** (`/api/upload`, `/api/uploads/[filename]`, `File` model logging, file upload input in Admin Gallery form)
- [x] **Razorpay Webhook Payment Receipt & Idempotency** (`app/api/payment/webhook/route.ts` & `verify/route.ts` create `Payment` receipt once and increment coupon usage)
- [x] **Coupon Limits** (`minAmount`, `maxUses`, `usedCount` in `Coupon` model, validated in `/api/coupons/validate` & `/api/payment/create-order`, configurable in `/admin/coupons`)
- [x] **Dynamic Contact Page** (`app/(site)/contact/page.tsx` reads live phone, WhatsApp, email, address & timings from `/api/settings`)
- [x] **Scannable QR Code on Digital Membership Pass** (`qrcode` data URL rendered on `/dashboard`)
- [x] **Unused Reference Images Cleanup** (Removed `public/images/Refrence_Images/` — ~17.62 MB saved)
- [x] **Reception Camera QR Scanner** (`components/admin/QrScanner.tsx` using `jsqr` inside `/admin/attendance` for instant check-in & expired-membership alerts)
- [x] **Automated Daily Expiry & Fee Reminders API** (`/api/cron/reminders` protected by `CRON_SECRET` or admin session + **Send Due/Expiry Reminders** button on `/admin`)
- [x] **Staff / Receptionist Role-Based Access (RBAC)** (`admin` / `staff` role on `Admin` model, `/api/admin/staff`, `StaffManager` in `/admin/settings`, sensitive pages & revenue/profit cards restricted for `staff`)
- [x] **Revenue vs Expenses & Shift Occupancy Charts** (live monthly bar charts & shift occupancy bars on `/admin`)
- [x] **Referral Code & Free 1-Day Trial Booking** (`referralCode`/`referredBy` on `Customer`, `/api/bookings/trial`, `FreeTrialButton` & referral card on `/dashboard`)

---

*Analysis generated by inspecting the live codebase of `d:\CodeTriTechnologies\Projects\E-commerce\library`.*
