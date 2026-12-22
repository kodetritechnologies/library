import crypto from "crypto";

export function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(String(otp).trim()).digest("hex");
}

export function verifyOtpHash(storedHash: string | undefined, providedOtp: string): boolean {
  if (!storedHash || !providedOtp) return false;
  const providedHash = hashOtp(providedOtp);
  const storedBuf = Buffer.from(storedHash, "hex");
  const providedBuf = Buffer.from(providedHash, "hex");
  if (storedBuf.length === 0 || storedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(storedBuf, providedBuf);
}
