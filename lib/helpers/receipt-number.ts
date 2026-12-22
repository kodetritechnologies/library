import crypto from "crypto";

export function makeReceiptNumber(): string {
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `AAI-${ymd}-${suffix}`;
}
