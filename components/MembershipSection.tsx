import Image from "next/image";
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
        {/* LEFT HEADING */}
        <div className="membership-intro">
          <h2>
            Our Membership
            <span>Plans</span>
          </h2>

          <div className="membership-underline" />

          <p>
            Choose the plan that
            <br />
            fits your study routine
          </p>

          <div className="membership-arrow">↗</div>
        </div>

        {/* MEMBERSHIP CARDS (Grid <= 4, Swiper Carousel > 4) */}
        <MembershipPlansSlider plans={plans} />

        {/* RIGHT ILLUSTRATION */}
        <div className="membership-art" style={{ justifyContent: "center" }}>
          <Image
            src="/images/membership-palace-illustration.webp"
            alt="Invest in your Goals — Apna Abhyas Indore"
            width={240}
            height={230}
            style={{
              mixBlendMode: "multiply",
              filter: "brightness(1.08) contrast(1.08)",
              WebkitMaskImage:
                "radial-gradient(ellipse 88% 88% at center, #000 62%, transparent 100%)",
              maskImage:
                "radial-gradient(ellipse 88% 88% at center, #000 62%, transparent 100%)",
              objectFit: "contain",
              width: "100%",
              maxWidth: 250,
              height: "auto",
            }}
          />
        </div>
      </div>
    </section>
  );
}
