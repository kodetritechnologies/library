"use client";

import { useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";
import "swiper/css";

const PLAN_ICON_MAP: Record<string, LucideIcon> = {
  Clock,
  Sun,
  CalendarDays,
  CalendarAlt: CalendarDays,
  Crown,
  Sparkles,
};

export interface FullPlanCardItem {
  id: string;
  name: string;
  description: string;
  price: number;
  billingPeriod: string;
  icon: string;
  isBestValue: boolean;
  features: string[];
}

function FullPlanCard({ plan }: { plan: FullPlanCardItem }) {
  const Icon = PLAN_ICON_MAP[plan.icon || "Clock"] || Clock;

  return (
    <article
      className={`membership-plan-card ${plan.isBestValue ? "popular-plan" : ""}`}
      style={{ height: "100%" }}
    >
      {plan.isBestValue && (
        <div className="membership-popular-badge">Best Value</div>
      )}

      <div className="membership-plan-icon">
        <Icon size={35} strokeWidth={2.2} />
      </div>

      <h3>{plan.name}</h3>

      <p className="membership-plan-description">{plan.description}</p>

      <div className="membership-price">
        <span>₹</span>
        {plan.price.toLocaleString("en-IN")}
        <small>/ {plan.billingPeriod || "Month"}</small>
      </div>

      <div className="membership-plan-divider" />

      <ul>
        {(plan.features || []).map((feature) => (
          <li key={feature}>
            <CheckCircle2 size={16} />
            {feature}
          </li>
        ))}
      </ul>

      <Link
        href={`/dashboard/bookings?plan=${encodeURIComponent(plan.name)}`}
        className="membership-join-btn"
      >
        Book Seat <ArrowRight size={16} />
      </Link>
    </article>
  );
}

export default function MembershipPagePlansSlider({
  plans,
}: {
  plans: FullPlanCardItem[];
}) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);

  if (plans.length <= 4) {
    return (
      <div className="membership-plans-grid">
        {plans.map((plan) => (
          <FullPlanCard key={plan.id} plan={plan} />
        ))}
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          aria-label="Previous plans"
          onClick={() => swiper?.slidePrev()}
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: "1px solid #d9cbb8",
            background: "#fffaf2",
            color: "#5a0b0d",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          aria-label="Next plans"
          onClick={() => swiper?.slideNext()}
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: "1px solid #d9cbb8",
            background: "#fffaf2",
            color: "#5a0b0d",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <Swiper
        onSwiper={setSwiper}
        spaceBetween={18}
        slidesPerView={1.15}
        breakpoints={{
          640: { slidesPerView: 2 },
          960: { slidesPerView: 3 },
          1200: { slidesPerView: 4 },
        }}
        style={{ paddingTop: 14, paddingBottom: 10, paddingLeft: 4, paddingRight: 4 }}
      >
        {plans.map((plan) => (
          <SwiperSlide key={plan.id} style={{ height: "auto" }}>
            <FullPlanCard plan={plan} />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
