import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret.trim();
  }
  throw new Error("JWT_SECRET environment variable is required");
}

async function verifyJwt(token: string) {
  const secret = new TextEncoder().encode(getJwtSecret());
  const { payload } = await jwtVerify(token, secret, {
    algorithms: ["HS256"],
  });
  return payload as { role?: string };
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    const token = req.cookies.get("adminToken")?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    try {
      const payload = await verifyJwt(token);
      if (payload.role !== "admin" && payload.role !== "staff") {
        return NextResponse.redirect(new URL("/admin/login", req.url));
      }
      return NextResponse.next();
    } catch {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
  }

  if (pathname.startsWith("/dashboard")) {
    const token = req.cookies.get("customerToken")?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/?auth=login", req.url));
    }
    try {
      const payload = await verifyJwt(token);
      if (payload.role !== "customer") {
        return NextResponse.redirect(new URL("/?auth=login", req.url));
      }
      return NextResponse.next();
    } catch {
      return NextResponse.redirect(new URL("/?auth=login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*"],
};
