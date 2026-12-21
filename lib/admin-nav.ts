export type AdminSectionKind =
  | "seats"
  | "plans"
  | "facilities"
  | "categories"
  | "gallery"
  | "reviews"
  | "bookings"
  | "payments"
  | "expenses"
  | "attendance"
  | "lockers"
  | "shifts"
  | "notices"
  | "coupons"
  | "enquiries"
  | "customers"
  | "settings"
  | "social-links"
  | "whatsapp-settings"
  | "smtp-settings"
  | "payment-settings"
  | "staff-settings";

export interface AdminSectionConfig {
  slug: AdminSectionKind;
  label: string;
  name: string;
  kind: AdminSectionKind;
}

export const SETTINGS_SLUGS = new Set<AdminSectionKind>([
  "settings",
  "social-links",
  "whatsapp-settings",
  "smtp-settings",
  "payment-settings",
  "staff-settings",
]);

export const ADMIN_ONLY_SECTIONS = new Set<AdminSectionKind>([
  "expenses",
  "plans",
  "coupons",
  ...SETTINGS_SLUGS,
]);

export const SECTIONS: AdminSectionConfig[] = [
  { slug: "seats", label: "Seats & Room", name: "Library Room & Seat Map", kind: "seats" },
  { slug: "bookings", label: "Bookings", name: "Seat & Plan Bookings", kind: "bookings" },
  { slug: "attendance", label: "Attendance", name: "Daily Entry & Check-In Log", kind: "attendance" },
  { slug: "payments", label: "Payments", name: "Fee Collection & Receipts", kind: "payments" },
  { slug: "expenses", label: "Expenses", name: "Library Expenses", kind: "expenses" },
  { slug: "lockers", label: "Lockers", name: "Locker & Deposit Management", kind: "lockers" },
  { slug: "shifts", label: "Shifts", name: "Shift Master & Timings", kind: "shifts" },
  { slug: "notices", label: "Notices", name: "Library Notice Board", kind: "notices" },
  { slug: "coupons", label: "Coupons", name: "Offer & Coupon Codes", kind: "coupons" },
  { slug: "enquiries", label: "Enquiries", name: "Contact & Support Enquiries", kind: "enquiries" },
  { slug: "plans", label: "Plans", name: "Membership Plans", kind: "plans" },
  { slug: "facilities", label: "Facilities", name: "Library Facilities", kind: "facilities" },
  { slug: "categories", label: "Categories", name: "Gallery Categories", kind: "categories" },
  { slug: "gallery", label: "Gallery", name: "Gallery Items", kind: "gallery" },
  { slug: "reviews", label: "Reviews", name: "Student Reviews", kind: "reviews" },
  { slug: "customers", label: "Customers", name: "Registered Members & KYC", kind: "customers" },
  { slug: "settings", label: "General Settings", name: "General Library Settings", kind: "settings" },
  { slug: "social-links", label: "Social Links", name: "Social Media Links", kind: "social-links" },
  { slug: "whatsapp-settings", label: "WhatsApp API", name: "WhatsApp Business Cloud API", kind: "whatsapp-settings" },
  { slug: "smtp-settings", label: "SMTP Email", name: "SMTP Email Settings", kind: "smtp-settings" },
  { slug: "payment-settings", label: "Razorpay", name: "Razorpay Payment Gateway", kind: "payment-settings" },
  { slug: "staff-settings", label: "Staff Accounts", name: "Staff & Receptionist Accounts", kind: "staff-settings" },
];
