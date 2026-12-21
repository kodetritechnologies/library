export type ValidationErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HOSTNAME_RE = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

function isValidHttpUrl(value: string, allowedHosts?: string[]): boolean {
  try {
    const u = new URL(value.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    if (!allowedHosts || allowedHosts.length === 0) return true;
    const host = u.hostname.toLowerCase();
    return allowedHosts.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export function firstError(errors: ValidationErrors): string {
  const keys = Object.keys(errors);
  return keys.length > 0 ? errors[keys[0]] : "";
}

export function validateGeneralSettings(
  input: Record<string, unknown>,
  options: { partial?: boolean } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const has = (k: string) =>
    !options.partial || Object.prototype.hasOwnProperty.call(input, k);

  if (has("libraryName")) {
    const v = String(input.libraryName ?? "").trim();
    if (!v) errors.libraryName = "Library name is required.";
    else if (v.length < 2) errors.libraryName = "Library name must be at least 2 characters.";
    else if (v.length > 80) errors.libraryName = "Library name cannot exceed 80 characters.";
  }

  if (has("phone")) {
    const v = String(input.phone ?? "").trim();
    const digits = v.replace(/\D/g, "");
    if (!v) errors.phone = "Display phone number is required.";
    else if (!/^[+\d\s\-()]+$/.test(v) || digits.length < 7 || digits.length > 15) {
      errors.phone = "Enter a valid phone number (7–15 digits).";
    }
  }

  if (has("email")) {
    const v = String(input.email ?? "").trim();
    if (!v) errors.email = "Contact email is required.";
    else if (!isValidEmail(v)) errors.email = "Enter a valid email address.";
  }

  if (has("address")) {
    const v = String(input.address ?? "").trim();
    if (!v) errors.address = "Library address is required.";
    else if (v.length < 5) errors.address = "Address must be at least 5 characters.";
    else if (v.length > 200) errors.address = "Address cannot exceed 200 characters.";
  }

  if (has("timings")) {
    const v = String(input.timings ?? "").trim();
    if (!v) errors.timings = "Timings are required.";
    else if (v.length < 3) errors.timings = "Timings must be at least 3 characters.";
    else if (v.length > 80) errors.timings = "Timings cannot exceed 80 characters.";
  }

  return errors;
}

export function validateSocialLinks(
  input: Record<string, unknown>,
  options: { partial?: boolean } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const has = (k: string) =>
    !options.partial || Object.prototype.hasOwnProperty.call(input, k);

  if (has("instagram")) {
    const v = String(input.instagram ?? "").trim();
    if (v && !isValidHttpUrl(v, ["instagram.com"])) {
      errors.instagram = "Enter a valid Instagram URL (https://instagram.com/...).";
    }
  }

  if (has("youtube")) {
    const v = String(input.youtube ?? "").trim();
    if (v && !isValidHttpUrl(v, ["youtube.com", "youtu.be"])) {
      errors.youtube = "Enter a valid YouTube URL (https://youtube.com/...).";
    }
  }

  if (has("telegram")) {
    const v = String(input.telegram ?? "").trim();
    if (v && !isValidHttpUrl(v, ["t.me", "telegram.me"])) {
      errors.telegram = "Enter a valid Telegram URL (https://t.me/...).";
    }
  }

  if (has("whatsapp")) {
    const v = String(input.whatsapp ?? "").trim();
    if (v) {
      if (!/^\d+$/.test(v)) {
        errors.whatsapp = "WhatsApp number must contain digits only (no +, spaces, or dashes).";
      } else if (v.length < 10 || v.length > 15) {
        errors.whatsapp = "Enter 10–15 digits including country code (e.g. 917311234567).";
      }
    }
  }

  return errors;
}

export function validateWhatsAppSettings(
  input: {
    isActive?: boolean;
    phoneNumberId?: unknown;
    accessToken?: unknown;
  },
  options: { tokenAlreadySet?: boolean } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const isActive = Boolean(input.isActive);
  const phoneNumberId = String(input.phoneNumberId ?? "").trim();
  const accessToken = String(input.accessToken ?? "").trim();

  if (isActive && !phoneNumberId) {
    errors.phoneNumberId = "Phone Number ID is required when WhatsApp API is enabled.";
  } else if (phoneNumberId && !/^\d{8,20}$/.test(phoneNumberId)) {
    errors.phoneNumberId = "Phone Number ID must be 8–20 digits only.";
  }

  if (isActive && !accessToken && !options.tokenAlreadySet) {
    errors.accessToken = "Access token is required to enable WhatsApp Cloud API.";
  } else if (accessToken && accessToken.length < 20) {
    errors.accessToken = "Access token looks too short (minimum 20 characters).";
  }

  return errors;
}

export function validateSmtpSettings(
  input: {
    isActive?: boolean;
    host?: unknown;
    port?: unknown;
    user?: unknown;
    pass?: unknown;
    fromName?: unknown;
    fromEmail?: unknown;
  },
  options: { passAlreadySet?: boolean } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const isActive = Boolean(input.isActive);
  const host = String(input.host ?? "").trim();
  const portStr = String(input.port ?? "").trim();
  const user = String(input.user ?? "").trim();
  const pass = String(input.pass ?? "").trim();
  const fromName = String(input.fromName ?? "").trim();
  const fromEmail = String(input.fromEmail ?? "").trim();

  if (isActive && !host) {
    errors.host = "SMTP host is required when SMTP is enabled.";
  } else if (host && !HOSTNAME_RE.test(host)) {
    errors.host = "Enter a valid hostname without https:// (e.g. smtp.gmail.com).";
  }

  if (portStr) {
    const portNum = Number(portStr);
    if (!/^\d+$/.test(portStr) || portNum < 1 || portNum > 65535) {
      errors.port = "Port must be a number between 1 and 65535 (e.g. 587 or 465).";
    }
  } else if (isActive) {
    errors.port = "SMTP port is required.";
  }

  if (isActive && !user) {
    errors.user = "SMTP username or email is required.";
  } else if (user && /\s/.test(user)) {
    errors.user = "Username cannot contain spaces.";
  }

  if (isActive && !pass && !options.passAlreadySet) {
    errors.pass = "SMTP password / app password is required.";
  } else if (pass && pass.length < 4) {
    errors.pass = "Password must be at least 4 characters.";
  }

  if (fromName && fromName.length > 80) {
    errors.fromName = "From name cannot exceed 80 characters.";
  }

  if (fromEmail && !isValidEmail(fromEmail)) {
    errors.fromEmail = "Enter a valid sender email address.";
  }

  return errors;
}

export function validatePaymentSettings(
  input: {
    isActive?: boolean;
    mode?: unknown;
    testKeyId?: unknown;
    testKeySecret?: unknown;
    liveKeyId?: unknown;
    liveKeySecret?: unknown;
    webhookSecret?: unknown;
    currency?: unknown;
  },
  options: {
    testKeySecretSet?: boolean;
    liveKeySecretSet?: boolean;
  } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const isActive = Boolean(input.isActive);
  const mode = input.mode === "live" ? "live" : "test";
  const testKeyId = String(input.testKeyId ?? "").trim();
  const testKeySecret = String(input.testKeySecret ?? "").trim();
  const liveKeyId = String(input.liveKeyId ?? "").trim();
  const liveKeySecret = String(input.liveKeySecret ?? "").trim();
  const webhookSecret = String(input.webhookSecret ?? "").trim();
  const currency = String(input.currency ?? "").trim().toUpperCase();

  if (!currency) {
    errors.currency = "Currency code is required (e.g. INR).";
  } else if (!CURRENCY_RE.test(currency)) {
    errors.currency = "Use a 3-letter ISO currency code (e.g. INR, USD).";
  }

  if (testKeyId && (!testKeyId.startsWith("rzp_test_") || testKeyId.length < 14)) {
    errors.testKeyId = "Test Key ID must start with rzp_test_ (min 14 chars).";
  } else if (isActive && mode === "test" && !testKeyId) {
    errors.testKeyId = "Test Key ID is required in Test mode.";
  }

  if (testKeySecret && testKeySecret.length < 8) {
    errors.testKeySecret = "Test Key Secret must be at least 8 characters.";
  } else if (isActive && mode === "test" && !testKeySecret && !options.testKeySecretSet) {
    errors.testKeySecret = "Test Key Secret is required in Test mode.";
  }

  if (liveKeyId && (!liveKeyId.startsWith("rzp_live_") || liveKeyId.length < 14)) {
    errors.liveKeyId = "Live Key ID must start with rzp_live_ (min 14 chars).";
  } else if (isActive && mode === "live" && !liveKeyId) {
    errors.liveKeyId = "Live Key ID is required in Live mode.";
  }

  if (liveKeySecret && liveKeySecret.length < 8) {
    errors.liveKeySecret = "Live Key Secret must be at least 8 characters.";
  } else if (isActive && mode === "live" && !liveKeySecret && !options.liveKeySecretSet) {
    errors.liveKeySecret = "Live Key Secret is required in Live mode.";
  }

  if (webhookSecret && webhookSecret.length < 6) {
    errors.webhookSecret = "Webhook secret must be at least 6 characters.";
  }

  return errors;
}

export function validateStaffAccount(input: {
  name?: unknown;
  email?: unknown;
  role?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim();

  if (!name) errors.name = "Full name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 80) errors.name = "Name cannot exceed 80 characters.";

  if (!email) errors.email = "Login email is required.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";

  if (input.role && input.role !== "admin" && input.role !== "staff") {
    errors.role = "Invalid role selected.";
  }

  return errors;
}

export function validateGalleryItem(input: {
  name?: unknown;
  category?: unknown;
  image?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.name ?? "").trim();
  const category = String(input.category ?? "").trim();
  const image = String(input.image ?? "").trim();

  if (!name) errors.name = "Photo title is required.";
  else if (name.length < 2) errors.name = "Title must be at least 2 characters.";
  else if (name.length > 80) errors.name = "Title cannot exceed 80 characters.";

  if (!category) errors.category = "Category is required.";

  if (!image) {
    errors.image = "Image path or URL is required.";
  } else if (!image.startsWith("/") && !isValidHttpUrl(image)) {
    errors.image = "Enter a valid local path (/images/...) or http(s):// URL.";
  }

  return errors;
}

export function validateReviewItem(input: {
  name?: unknown;
  role?: unknown;
  rating?: unknown;
  message?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.name ?? "").trim();
  const role = String(input.role ?? "").trim();
  const ratingRaw = input.rating === "" || input.rating === undefined ? 5 : Number(input.rating);
  const message = String(input.message ?? "").trim();

  if (!name) errors.name = "Student name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 60) errors.name = "Name cannot exceed 60 characters.";

  if (role.length > 60) errors.role = "Role / exam cannot exceed 60 characters.";

  if (!Number.isInteger(ratingRaw) || ratingRaw < 1 || ratingRaw > 5) {
    errors.rating = "Rating must be between 1 and 5.";
  }

  if (!message) errors.message = "Review message is required.";
  else if (message.length < 10) errors.message = "Review must be at least 10 characters.";
  else if (message.length > 600) errors.message = "Review cannot exceed 600 characters.";

  return errors;
}

export function validateFacilityItem(input: {
  name?: unknown;
  description?: unknown;
  icon?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.name ?? "").trim();
  const description = String(input.description ?? "").trim();

  if (!name) errors.name = "Facility name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 60) errors.name = "Name cannot exceed 60 characters.";

  if (!description) errors.description = "Description is required.";
  else if (description.length < 8) errors.description = "Description must be at least 8 characters.";
  else if (description.length > 300) errors.description = "Description cannot exceed 300 characters.";

  return errors;
}

export function validatePlanItem(input: {
  name?: unknown;
  duration?: unknown;
  price?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.name ?? "").trim();
  const duration = String(input.duration ?? "").trim();
  const priceStr = String(input.price ?? "").trim();
  const priceNum = Number(priceStr);

  if (!name) errors.name = "Plan name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 60) errors.name = "Name cannot exceed 60 characters.";

  if (!duration) errors.duration = "Duration is required (e.g. 8 Hours / Day).";
  else if (duration.length < 2) errors.duration = "Duration is too short.";
  else if (duration.length > 60) errors.duration = "Duration cannot exceed 60 characters.";

  if (!priceStr) errors.price = "Price is required.";
  else if (Number.isNaN(priceNum) || priceNum < 0) errors.price = "Enter a valid non-negative price.";
  else if (priceNum > 100000) errors.price = "Price seems too high (max ₹1,00,000).";

  return errors;
}

export function validateCouponItem(input: {
  code?: unknown;
  discountType?: unknown;
  discountValue?: unknown;
  minAmount?: unknown;
  maxUses?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const code = String(input.code ?? "").trim().toUpperCase();
  const discountType = input.discountType === "percent" ? "percent" : "flat";
  const valStr = String(input.discountValue ?? "").trim();
  const valNum = Number(valStr);
  const minStr = String(input.minAmount ?? "").trim();
  const maxStr = String(input.maxUses ?? "").trim();

  if (!code) errors.code = "Coupon code is required.";
  else if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
    errors.code = "Use 3–20 uppercase letters, numbers, _ or - (no spaces).";
  }

  if (!valStr) errors.discountValue = "Discount value is required.";
  else if (Number.isNaN(valNum) || valNum <= 0) {
    errors.discountValue = "Discount must be greater than 0.";
  } else if (discountType === "percent" && valNum > 100) {
    errors.discountValue = "Percent discount cannot exceed 100%.";
  } else if (discountType === "flat" && valNum > 100000) {
    errors.discountValue = "Flat discount seems too high.";
  }

  if (minStr && (Number.isNaN(Number(minStr)) || Number(minStr) < 0)) {
    errors.minAmount = "Min order amount cannot be negative.";
  }

  if (maxStr && (Number.isNaN(Number(maxStr)) || Number(maxStr) < 0 || !Number.isInteger(Number(maxStr)))) {
    errors.maxUses = "Max uses must be a whole number (0 or more).";
  }

  return errors;
}

export function validateNoticeItem(input: {
  title?: unknown;
  message?: unknown;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  const title = String(input.title ?? "").trim();
  const message = String(input.message ?? "").trim();

  if (!title) errors.title = "Notice title is required.";
  else if (title.length < 2) errors.title = "Title must be at least 2 characters.";
  else if (title.length > 100) errors.title = "Title cannot exceed 100 characters.";

  if (!message) errors.message = "Announcement message is required.";
  else if (message.length < 5) errors.message = "Message must be at least 5 characters.";
  else if (message.length > 600) errors.message = "Message cannot exceed 600 characters.";

  return errors;
}

export function validateBookingItem(input: Record<string, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.customerName ?? "").trim();
  const email = String(input.customerEmail ?? "").trim();
  const phone = String(input.customerPhone ?? "").trim();
  const planId = String(input.planId ?? "").trim();
  const duration = Number(input.durationDays ?? 30);
  const amountPaid = Number(input.amountPaid ?? 0);
  const discount = Number(input.discount ?? 0);
  const deposit = Number(input.securityDeposit ?? 0);

  if (!name) errors.customerName = "Member name is required.";
  else if (name.length < 2) errors.customerName = "Name must be at least 2 characters.";

  if (!email) errors.customerEmail = "Member email is required.";
  else if (!isValidEmail(email)) errors.customerEmail = "Enter a valid email address.";

  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      errors.customerPhone = "Enter a valid phone number (10–15 digits).";
    }
  }

  if (!planId) errors.planId = "Please select a membership plan.";
  if (Number.isNaN(duration) || duration < 1 || duration > 365) {
    errors.durationDays = "Duration must be between 1 and 365 days.";
  }
  if (Number.isNaN(amountPaid) || amountPaid < 0) errors.amountPaid = "Cannot be negative.";
  if (Number.isNaN(discount) || discount < 0) errors.discount = "Cannot be negative.";
  if (Number.isNaN(deposit) || deposit < 0) errors.securityDeposit = "Cannot be negative.";

  return errors;
}

export function validatePaymentItem(input: Record<string, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.customerName ?? "").trim();
  const email = String(input.customerEmail ?? "").trim();
  const phone = String(input.customerPhone ?? "").trim();
  const amountStr = String(input.amount ?? "").trim();
  const amount = Number(amountStr);

  if (!name) errors.customerName = "Member name is required.";
  else if (name.length < 2) errors.customerName = "Name must be at least 2 characters.";

  if (email && !isValidEmail(email)) {
    errors.customerEmail = "Enter a valid email address.";
  }

  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      errors.customerPhone = "Enter a valid phone number (10–15 digits).";
    }
  }

  if (!amountStr) errors.amount = "Amount is required.";
  else if (Number.isNaN(amount) || amount <= 0) errors.amount = "Amount must be greater than 0.";

  return errors;
}

export function validateExpenseItem(input: Record<string, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  const title = String(input.title ?? "").trim();
  const amountStr = String(input.amount ?? "").trim();
  const amount = Number(amountStr);

  if (!title) errors.title = "Expense title is required.";
  else if (title.length < 2) errors.title = "Title must be at least 2 characters.";

  if (!amountStr) errors.amount = "Amount is required.";
  else if (Number.isNaN(amount) || amount <= 0) errors.amount = "Amount must be greater than 0.";

  return errors;
}

export function validateAttendanceItem(input: Record<string, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  const email = String(input.customerEmail ?? "").trim();
  const name = String(input.customerName ?? "").trim();

  if (!email) errors.customerEmail = "Student email is required.";
  else if (!isValidEmail(email)) errors.customerEmail = "Enter a valid email address.";

  if (name && name.length < 2) errors.customerName = "Name must be at least 2 characters.";

  return errors;
}

export function validateLockerItem(input: Record<string, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  const lockerNumber = String(input.lockerNumber ?? "").trim();
  const email = String(input.assignedToEmail ?? "").trim();
  const deposit = Number(input.depositAmount ?? 0);

  if (!lockerNumber) errors.lockerNumber = "Locker number is required.";
  if (email && !isValidEmail(email)) errors.assignedToEmail = "Enter a valid email address.";
  if (Number.isNaN(deposit) || deposit < 0) errors.depositAmount = "Deposit cannot be negative.";

  return errors;
}

export function validateShiftItem(input: Record<string, unknown>): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = String(input.name ?? "").trim();
  const startTime = String(input.startTime ?? "").trim();
  const endTime = String(input.endTime ?? "").trim();
  const multiplier = Number(input.priceMultiplier ?? 1);

  if (!name) errors.name = "Shift name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";

  if (!startTime) errors.startTime = "Start time is required.";
  if (!endTime) errors.endTime = "End time is required.";
  if (Number.isNaN(multiplier) || multiplier < 0) {
    errors.priceMultiplier = "Multiplier cannot be negative.";
  }

  return errors;
}
