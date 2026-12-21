"use client";

import { useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import {
  FaCalendarAlt,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaCrown,
  FaSun,
} from "react-icons/fa";
import type { IconType } from "react-icons";
import "swiper/css";

export interface MembershipPlanItem {
  id: string;
  name: string;
  price: number;
  billingPeriod: string;
  icon: string;
  isBestValue: boolean;
}

const PLAN_ICONS: Record<string, IconType> = {
  Clock: FaClock,
  Sun: FaSun,
  CalendarDays: FaCalendarAlt,
  CalendarAlt: FaCalendarAlt,
  Crown: FaCrown,
};

function PlanCard({ plan }: { plan: MembershipPlanItem }) {
  const Icon = PLAN_ICONS[plan.icon || "Clock"] || FaClock;

  return (
    <div
      className={`membership-card ${plan.isBestValue ? "featured" : ""}`}
      style={{ height: "100%" }}
    >
      {plan.isBestValue && <span className="best-value">Best Value</span>}

      <Icon className="membership-icon" />

      <h3>{plan.name}</h3>

      <div className="membership-price">
        <strong>₹{plan.price.toLocaleString("en-IN")}</strong>
        <span>/ {plan.billingPeriod || "Month"}</span>
      </div>

      <Link href="/membership" className="membership-button">
        Join Now <span>→</span>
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
    <div style={{ position: "relative", minWidth: 0, flex: 1 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <button
          type="button"
          aria-label="Previous plans"
          onClick={() => swiper?.slidePrev()}
          style={{
            width: 34,
            height: 34,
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
          <FaChevronLeft size={12} />
        </button>
        <button
          type="button"
          aria-label="Next plans"
          onClick={() => swiper?.slideNext()}
          style={{
            width: 34,
            height: 34,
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
          <FaChevronRight size={12} />
        </button>
      </div>

      <Swiper
        onSwiper={setSwiper}
        spaceBetween={16}
        slidesPerView={1.2}
        breakpoints={{
          560: { slidesPerView: 2 },
          900: { slidesPerView: 3 },
          1200: { slidesPerView: 4 },
        }}
        style={{ paddingTop: 14, paddingBottom: 6, paddingLeft: 4, paddingRight: 4 }}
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
