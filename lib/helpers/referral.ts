import Customer from "@/lib/db/models/Customer";
import Booking from "@/lib/db/models/Booking";

export function getReferralDiscountAmount(): number {
  const raw = Number(process.env.REFERRAL_DISCOUNT_AMOUNT);
  if (!Number.isNaN(raw) && raw > 0) return Math.round(raw);
  return 100;
}

export async function findValidReferrer(
  code: string,
  excludeCustomerId?: string,
  excludeEmail?: string
) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;

  const referrer = await Customer.findOne({
    referralCode: normalized,
    isActive: { $ne: false },
    deletedAt: null,
  })
    .select("_id email referralCode name")
    .lean();

  if (!referrer) return null;
  if (excludeCustomerId && String(referrer._id) === excludeCustomerId) {
    return null;
  }
  if (excludeEmail && referrer.email === excludeEmail.toLowerCase()) {
    return null;
  }
  return referrer;
}

export interface ReferralResolution {
  valid: boolean;
  code: string;
  discount: number;
  referrerId?: string;
  message?: string;
}

export async function resolveReferralDiscount(opts: {
  code: string;
  price: number;
  customerId?: string;
  customerEmail?: string;
}): Promise<ReferralResolution> {
  const code = String(opts.code || "").trim().toUpperCase();
  if (!code) {
    return { valid: false, code: "", discount: 0, message: "Enter a code" };
  }

  const referrer = await Customer.findOne({
    referralCode: code,
    isActive: { $ne: false },
    deletedAt: null,
  })
    .select("_id email referralCode")
    .lean();

  if (!referrer) {
    return { valid: false, code, discount: 0, message: "Invalid or inactive coupon/referral code" };
  }

  if (
    (opts.customerId && String(referrer._id) === opts.customerId) ||
    (opts.customerEmail && referrer.email === opts.customerEmail.toLowerCase())
  ) {
    return {
      valid: false,
      code,
      discount: 0,
      message: "You cannot use your own referral code.",
    };
  }

  if (opts.customerId || opts.customerEmail) {
    const priorConfirmed = await Booking.countDocuments({
      deletedAt: null,
      status: "confirmed",
      planName: { $ne: "Free 1-Day Trial" },
      $or: [
        ...(opts.customerId ? [{ customerId: opts.customerId }] : []),
        ...(opts.customerEmail ? [{ customerEmail: opts.customerEmail.toLowerCase() }] : []),
      ],
    });
    if (priorConfirmed > 0) {
      return {
        valid: false,
        code,
        discount: 0,
        message: "Referral discount is valid only on your first membership booking.",
      };
    }
  }

  const reward = getReferralDiscountAmount();
  const discount = Math.min(Math.max(0, opts.price), reward);
  return {
    valid: true,
    code,
    discount,
    referrerId: String(referrer._id),
    message: `Referral code ${code} applied! You save ₹${discount}.`,
  };
}
