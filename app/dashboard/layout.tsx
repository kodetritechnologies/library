import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { requireCustomer } from "@/lib/auth";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";

const DASHBOARD_NAV = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/bookings", label: "Bookings" },
  { href: "/dashboard/lockers", label: "Locker" },
  { href: "/dashboard/profile", label: "Profile" },
  { href: "/dashboard/support", label: "Support" },
];

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const customer = await requireCustomer();
  await dbConnect();
  const doc = await Customer.findById(customer.id).select("name avatar").lean();
  return (
    <Shell
      kind="customer"
      name={doc?.name || customer.name}
      avatar={doc?.avatar || ""}
      label="Member Dashboard"
      nav={DASHBOARD_NAV}
    >
      {children}
    </Shell>
  );
}
