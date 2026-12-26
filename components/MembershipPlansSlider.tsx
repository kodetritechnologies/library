"use client";

import { useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Sun,
  type LucideIcon,
} from "lucide-react";
import "swiper/css";

export interface MembershipPlanItem {
  id: string;
  name: string;
  price: number;
  billingPeriod: string;
  icon: string;
  isBestValue: boolean;
}

const PLAN_ICONS: Record<string, LucideIcon> = {
  Clock,
  Sun,
  CalendarDays,
  CalendarAlt: CalendarDays,
  Crown,
};

function PlanCard({ plan }: { plan: MembershipPlanItem }) {
  const Icon = PLAN_ICONS[plan.icon || "Clock"] || Clock;

  return (
    <div className={`membership-card ${plan.isBestValue ? "featured" : ""}`}>
      {plan.isBestValue && <span className="best-value">Best Value</span>}

      <div className="membership-card-top">
        <div className="membership-icon-wrap">
          <Icon className="membership-icon" size={20} strokeWidth={1.75} />
        </div>
        <h3>{plan.name}</h3>
      </div>

      <div className="membership-price">
        <strong>₹{plan.price.toLocaleString("en-IN")}</strong>
        <span>/ {plan.billingPeriod || "Month"}</span>
      </div>

      <Link href="/membership" className="membership-button">
        <span>Join Now</span>
        <ArrowRight size={15} strokeWidth={2.2} />
      </Link>
    </div>
  );
}

export default function MembershipPlansSlider({
  plans,
}: {
  plans: MembershipPlanItem[];
}) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);

  if (plans.length <= 4) {
    return (
      <div className="membership-plans">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </div>
    );
  }

  return (
    <div className="membership-slider-wrap">
      <div className="membership-slider-controls">
        <button
          type="button"
          className="slider-circle-btn"
          aria-label="Previous plans"
          onClick={() => swiper?.slidePrev()}
        >
          <ChevronLeft size={16} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="slider-circle-btn"
          aria-label="Next plans"
          onClick={() => swiper?.slideNext()}
        >
          <ChevronRight size={16} strokeWidth={2} />
        </button>
      </div>

      <Swiper
        onSwiper={setSwiper}
        spaceBetween={18}
        slidesPerView={1.15}
        breakpoints={{
          560: { slidesPerView: 2 },
          900: { slidesPerView: 3 },
          1200: { slidesPerView: 4 },
        }}
        style={{ paddingTop: 14, paddingBottom: 6 }}
      >
        {plans.map((plan) => (
          <SwiperSlide key={plan.id} style={{ height: "auto" }}>
            <PlanCard plan={plan} />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
