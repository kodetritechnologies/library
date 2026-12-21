export const SHIFT_OPTIONS = [
  "Morning (6 AM - 12 PM)",
  "Afternoon (12 PM - 6 PM)",
  "Evening (6 PM - 12 AM)",
  "Full Day / 24x7",
] as const;

export function shiftsConflict(a: string, b: string): boolean {
  if (!a || !b) return true;
  if (a.trim().toLowerCase() === b.trim().toLowerCase()) return true;
  if (
    a.toLowerCase().includes("full day") ||
    b.toLowerCase().includes("full day")
  ) {
    return true;
  }
  return false;
}

export function computeEndDate(startDate: string, durationDays = 30): string {
  const days = Math.max(1, Number(durationDays) || 30);
  const d = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days - 1);
    return fallback.toISOString().slice(0, 10);
  }
  d.setUTCDate(d.getUTCDate() + days - 1);
  return d.toISOString().slice(0, 10);
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDaysRemaining(endDate?: string): number | null {
  if (!endDate) return null;
  const today = new Date(`${getTodayIso()}T00:00:00Z`).getTime();
  const end = new Date(`${endDate}T00:00:00Z`).getTime();
  if (Number.isNaN(end)) return null;
  return Math.ceil((end - today) / (1000 * 60 * 60 * 24));
}

export function isBookingExpired(endDate?: string): boolean {
  const rem = getDaysRemaining(endDate);
  return rem !== null && rem < 0;
}

export function formatWhatsAppUrl(phone: string, text: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  const normalized =
    digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function getShiftBadge(shift: string): string {
  const s = (shift || "").toLowerCase();
  if (s.includes("morning")) return "M";
  if (s.includes("afternoon")) return "A";
  if (s.includes("evening")) return "E";
  if (s.includes("full day")) return "FD";
  return s.slice(0, 2).toUpperCase() || "S";
}
