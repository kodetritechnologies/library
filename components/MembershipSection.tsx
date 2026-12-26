import Link from "next/link";
import { ArrowRight } from "lucide-react";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Plan from "@/lib/db/models/Plan";
import MembershipPlansSlider, {
  type MembershipPlanItem,
} from "./MembershipPlansSlider";

export default async function MembershipSection() {
  await dbConnect();
  await ensureSeeded();

  const docs = await Plan.find({ isActive: true, deletedAt: null })
    .sort({ price: 1 })
    .lean();

  const plans: MembershipPlanItem[] = docs.map((p) => ({
    id: String(p._id),
    name: p.name,
    price: Number(p.price || 0),
    billingPeriod: p.billingPeriod || "Month",
    icon: p.icon || "Clock",
    isBestValue: Boolean(p.isBestValue),
  }));

  return (
    <section className="membership-section">
      <div className="membership-container">
        <div className="membership-header">
          <div>
            <span className="section-eyebrow">Membership</span>
            <h2 className="section-heading">Simple, transparent plans</h2>
            <p className="membership-sub">
              Pick a shift that matches your study schedule. No hidden charges.
            </p>
          </div>
          <Link href="/membership" className="membership-all-link">
            <span>Compare all plans</span>
            <ArrowRight size={15} strokeWidth={2.2} />
          </Link>
        </div>

        <MembershipPlansSlider plans={plans} />
      </div>
    </section>
  );
}
