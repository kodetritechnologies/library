import crypto from "crypto";
import jwt from "jsonwebtoken";

declare global {
  var _ephemeralJwtSecret: string | undefined;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret.trim();
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable is required in production");
  }
  if (!global._ephemeralJwtSecret) {
    global._ephemeralJwtSecret = crypto.randomBytes(32).toString("hex");
  }
  return global._ephemeralJwtSecret;
}

export interface TokenPayload {
  id: string;
  email: string;
  name: string;
  role: "admin" | "staff" | "customer";
}

export function generateToken(payload: TokenPayload) {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "7d",
  });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    }) as TokenPayload;
  } catch {
    return null;
  }
}
