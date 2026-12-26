import crypto from "crypto";

function getOtpKey(): string {
  const key = process.env.OTP_SECRET || process.env.JWT_SECRET;
  if (key && key.trim().length > 0) {
    return key.trim();
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("OTP_SECRET or JWT_SECRET is required in production");
  }
  return "dev-ephemeral-otp-key";
}

export function hashOtp(otp: string): string {
  return crypto
    .createHmac("sha256", getOtpKey())
    .update(String(otp).trim())
    .digest("hex");
}

export function verifyOtpHash(
  storedHash: string | undefined,
  providedOtp: string
): boolean {
  if (!storedHash || !providedOtp) return false;
  const providedHash = hashOtp(providedOtp);
  const storedBuf = Buffer.from(storedHash, "hex");
  const providedBuf = Buffer.from(providedHash, "hex");
  if (storedBuf.length === 0 || storedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(storedBuf, providedBuf);
}
