import Link from "next/link";
import Image from "next/image";
import {
  HelpCircle,
  ArrowRight,
  Star,
} from "lucide-react";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Plan from "@/lib/db/models/Plan";
import Facility from "@/lib/db/models/Facility";
import { getLucideIcon } from "@/lib/icons";
import MembershipPagePlansSlider, {
  type FullPlanCardItem,
} from "@/components/MembershipPagePlansSlider";

import "./membership.css";

export const dynamic = "force-dynamic";

export default async function Page() {
  await dbConnect();
  await ensureSeeded();

  const [plans, benefits] = await Promise.all([
    Plan.find({ isActive: true, deletedAt: null })
      .sort({ price: 1 })
      .lean(),
    Facility.find({ isActive: true, deletedAt: null })
      .sort({ createdAt: 1 })
      .limit(6)
      .lean(),
  ]);

  const planNames =
    plans.length > 0
      ? plans.map((p) => p.name).join(", ")
      : "flexible monthly membership options";
  const planPrices =
    plans.length > 0
      ? plans.map((p) => `₹${p.price.toLocaleString("en-IN")}`).join(", ")
      : "affordable monthly pricing";

  const dynamicFaqs = [
    {
      question: "Which membership plans are available?",
      answer: `We currently offer ${planNames}. You can book your preferred seat online from your dashboard or contact us for shift availability.`,
    },
    {
      question: "What are the monthly membership charges?",
      answer: `Our current monthly prices are ${planPrices} respectively. Contact the library for quarterly or long-term offers.`,
    },
    {
      question: "Is the library open 24x7?",
      answer:
        "Yes, the library offers 24x7 study access across Morning, Afternoon, Evening, and Full Day shifts.",
    },
    {
      question: "How can I join the library?",
      answer:
        "Click Book Seat on any plan above to submit an online seat request, or contact us through the Contact page or WhatsApp for walk-in admission.",
    },
  ];

  return (
    <main className="membership-page">

      <section className="membership-hero">
        <div className="membership-hero-content">
          <span className="membership-eyebrow">
            YOUR SUCCESS STARTS HERE
          </span>

          <h1>
            Choose Your
            <span> Membership Plan</span>
          </h1>

          <div className="membership-underline" />

          <p>
            The right study environment makes all the difference.
            Find a membership plan that fits your study routine
            and take one step closer to your dreams.
          </p>

          <Link href="#membership-plans" className="membership-primary-btn">
            Explore Plans <ArrowRight size={17} />
          </Link>

          <div className="membership-hero-note">
            <Star size={16} fill="currentColor" />
            Study Better. Grow Better.
          </div>
        </div>

        <div className="membership-hero-image">
          <div className="membership-image-decoration top">
            <span />
            <span />
            <span />
          </div>

          <Image
            src="/images/facilities/facilities-hero.webp"
            alt="Students studying in Apna Abhyas Indore"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

          <div className="membership-image-decoration bottom">
            <span />
            <span />
            <span />
          </div>
        </div>
      </section>

      <section
        className="membership-plans-section"
        id="membership-plans"
      >
        <div className="membership-section-heading">
          <span>FIND YOUR PERFECT PLAN</span>
          <h2>Our Membership Plans</h2>
          <div className="membership-underline center" />
          <p>
            Flexible monthly membership options for every study routine.
          </p>
        </div>

        <MembershipPagePlansSlider
          plans={plans.map(
            (plan): FullPlanCardItem => ({
              id: String(plan._id),
              name: plan.name,
              description: plan.description || "",
              price: Number(plan.price || 0),
              billingPeriod: plan.billingPeriod || "Month",
              icon: plan.icon || "Clock",
              isBestValue: Boolean(plan.isBestValue),
              features: plan.features || [],
            })
          )}
        />

        <p className="membership-plan-note">
          * Please contact the library to confirm current plan
          availability, timings and seat options.
        </p>
      </section>

      <section className="membership-benefits-section">
        <div className="membership-section-heading">
          <span>MORE THAN JUST A SEAT</span>
          <h2>Benefits of Membership</h2>
          <div className="membership-underline center" />
          <p>
            Everything you need to make your study hours productive.
          </p>
        </div>

        <div className="membership-benefits-grid">
          {benefits.map((benefit) => {
            const Icon = getLucideIcon(benefit.icon, HelpCircle);

            return (
              <div className="membership-benefit-card" key={String(benefit._id)}>
                <div className="membership-benefit-icon">
                  <Icon size={28} />
                </div>

                <div>
                  <h3>{benefit.name}</h3>
                  <p>{benefit.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="membership-comparison-section">
        <div className="membership-comparison-grid">
          <div className="membership-comparison-image">
            <Image
              src="/images/facilities/facility-reading-room.webp"
              alt="Apna Abhyas Indore reading room"
              fill
              sizes="(max-width: 950px) 100vw, 42vw"
            />
          </div>

          <div className="membership-comparison-content">
            <div className="membership-section-heading left">
              <span>MAKE THE RIGHT CHOICE</span>
              <h2>Compare Membership Plans</h2>
              <div className="membership-underline" />
            </div>

            <div className="membership-table-wrapper">
              <table className="membership-table">
                <thead>
                  <tr>
                    <th>Membership</th>
                    <th>Monthly Price</th>
                    <th>Study Access</th>
                    <th>Enquiry</th>
                  </tr>
                </thead>

                <tbody>
                  {plans.map((plan) => (
                    <tr
                      key={String(plan._id)}
                      className={plan.isBestValue ? "membership-table-highlight" : ""}
                    >
                      <td>{plan.name}</td>
                      <td>₹{plan.price.toLocaleString("en-IN")}</td>
                      <td>{plan.duration}</td>
                      <td>
                        <Link
                          href={`/dashboard/bookings?plan=${encodeURIComponent(
                            plan.name
                          )}`}
                        >
                          Book →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="membership-faq-section">
        <div className="membership-section-heading">
          <span>GOT QUESTIONS?</span>
          <h2>Frequently Asked Questions</h2>
          <div className="membership-underline center" />
        </div>

        <div className="membership-faq-list">
          {dynamicFaqs.map((faq) => (
            <details className="membership-faq-item" key={faq.question}>
              <summary>
                <span>
                  <HelpCircle size={19} />
                  {faq.question}
                </span>
                <span className="membership-faq-plus">+</span>
              </summary>

              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="membership-cta">
        <div>
          <h2>Ready to Invest in Your Future?</h2>
          <p>
            Take the first step towards a better and more focused
            study routine.
          </p>
        </div>

        <Link href="/contact" className="membership-cta-btn">
          Join Our Library <ArrowRight size={18} />
        </Link>
      </section>

    </main>
  );
}