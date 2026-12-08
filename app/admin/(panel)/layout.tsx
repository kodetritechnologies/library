import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { requireAdmin } from "@/lib/auth";
import { SECTIONS } from "@/lib/admin-nav";

export default async function Layout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return <Shell kind="admin" name={String(admin.name)} label="Admin panel" nav={[{ href: "/admin", label: "Overview" }, ...SECTIONS.map((s) => ({ href: `/admin/${s.slug}`, label: s.label }))]}>{children}</Shell>;
}
