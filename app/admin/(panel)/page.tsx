import Link from "next/link";
import { Card, PageHead, Stat } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { repo } from "@/lib/repo";

export default async function Page() {
  await requireAdmin();
  const [customers, newEnq, newBook, pending, plans] = await Promise.all([
    repo.count("customers"), repo.count("enquiries", { status: "new" }), repo.count("bookings", { status: "new" }), repo.count("reviews", { status: "pending" }), repo.count("plans", { enabled: { $ne: false } }),
  ]);
  return (
    <>
      <PageHead title="Admin Overview" sub="Live counts from the database." />
      <div className="d-cards">
        <Stat label="Registered customers" value={String(customers)} /><Stat label="New enquiries" value={String(newEnq)} /><Stat label="New booking requests" value={String(newBook)} />
        <Stat label="Reviews awaiting approval" value={String(pending)} /><Stat label="Active plans" value={String(plans)} />
      </div>
      <Card title="Quick links"><div className="d-actions"><Link className="btn sm" href="/admin/enquiries">Enquiries</Link><Link className="btn sm" href="/admin/bookings">Bookings</Link><Link className="btn sm" href="/admin/reviews">Reviews</Link><Link className="btn sm gold" href="/" target="_blank">View website</Link></div></Card>
    </>
  );
}
