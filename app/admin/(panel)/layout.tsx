import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_ONLY_SECTIONS, SECTIONS, SETTINGS_SLUGS } from "@/lib/admin-nav";

export default async function Layout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const isStaff = admin.role === "staff";

  const visibleSections = isStaff
    ? SECTIONS.filter((s) => !ADMIN_ONLY_SECTIONS.has(s.kind))
    : SECTIONS;

  const mainNav = visibleSections
    .filter((s) => !SETTINGS_SLUGS.has(s.kind))
    .map((s) => ({
      href: `/admin/${s.slug}`,
      label: s.label,
    }));

  const settingsChildren = visibleSections
    .filter((s) => SETTINGS_SLUGS.has(s.kind))
    .map((s) => ({
      href: `/admin/${s.slug}`,
      label: s.label,
    }));

  const nav = [
    { href: "/admin", label: "Overview" },
    ...mainNav,
    ...(settingsChildren.length > 0
      ? [
          {
            href: "/admin/settings",
            label: "Settings",
            children: settingsChildren,
          },
        ]
      : []),
  ];

  return (
    <Shell kind="admin" name={String(admin.name)} label="Admin panel" nav={nav}>
      {children}
    </Shell>
  );
}
