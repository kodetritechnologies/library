import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken, type TokenPayload } from "./jwt";

export const ADMIN_COOKIE = "adminToken";
export const CUSTOMER_COOKIE = "customerToken";

export async function getAdminSession(): Promise<TokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || (payload.role !== "admin" && payload.role !== "staff")) return null;
  return payload;
}

export async function getSuperAdminSession(): Promise<TokenPayload | null> {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") return null;
  return session;
}

export async function getCustomerSession(): Promise<TokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "customer") return null;
  return payload;
}

export async function requireAdmin(): Promise<TokenPayload> {
  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}

export async function requireCustomer(): Promise<TokenPayload> {
  const customer = await getCustomerSession();
  if (!customer) {
    redirect("/?auth=login");
  }
  return customer;
}
