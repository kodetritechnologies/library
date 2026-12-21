import { NextResponse } from "next/server";
import { ADMIN_COOKIE, CUSTOMER_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  let type: string | undefined;
  try {
    const body = await req.json();
    type = body?.type;
  } catch {
    type = undefined;
  }

  const res = NextResponse.json({ message: "Logged out successfully" });

  if (!type || type === "customer") {
    res.cookies.set(CUSTOMER_COOKIE, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
  }
  if (!type || type === "admin") {
    res.cookies.set(ADMIN_COOKIE, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
  }

  return res;
}
