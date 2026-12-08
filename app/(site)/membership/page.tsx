import Link from "next/link";
import {
  Clock,
  Sun,
  CalendarDays,
  Crown,
  Snowflake,
  Wifi,
  Armchair,
  ShieldCheck,
  Zap,
  Droplets,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Star,
} from "lucide-react";

import "./membership.css";

const plans = [
  {
    name: "6 Hours Plan",
    price: "600",
    icon: Clock,
    description: "A flexible choice for focused daily study.",
    features: [
      "6 hours of study access",
      "AC environment",
      "High-speed Wi-Fi",
      "Comfortable seating",
    ],
  },
  {
    name: "12 Hours Plan",
    price: "900",
    icon: Sun,
    description: "More time to prepare and achieve your goals.",
    features: [
      "12 hours of study access",
      "AC environment",
      "High-speed Wi-Fi",
      "Comfortable seating",
    ],
  },
  {
    name: "Full Day Plan",
    price: "1,200",
    icon: CalendarDays,
    description: "Make the most of your study routine.",
    popular: true,
    features: [
      "Full day study access",
      "AC environment",
      "High-speed Wi-Fi",
      "Comfortable seating",
    ],
  },
  {
    name: "Premium Seat",
    price: "1,500",
    icon: Crown,
    description: "Explore our premium membership option.",
    features: [
      "Premium seating option",
      "AC environment",
      "High-speed Wi-Fi",
      "Comfortable seating",
    ],
  },
];

const benefits = [
  {
    icon: Snowflake,
    title: "AC Environment",
    description: "A comfortable atmosphere for focused learning.",
  },
  {
    icon: Wifi,
    title: "High-Speed Wi-Fi",
    description: "Stay connected to your learning resources.",
  },
  {
    icon: Armchair,
    title: "Comfortable Seating",
    description: "Study comfortably during your sessions.",
  },
  {
    icon: ShieldCheck,
    title: "Safe & Peaceful",
    description: "A peaceful place to concentrate on your goals.",
  },
  {
    icon: Zap,
    title: "Power Backup",
    description: "Stay focused with backup power facilities.",
  },
  {
    icon: Droplets,
    title: "Drinking Water",
    description: "Stay refreshed during your study hours.",
  },
];

const faqs = [
  {
    question: "Which membership plans are available?",
    answer:
      "We currently showcase 6 Hours, 12 Hours, Full Day and Premium Seat membership options. Contact us for current availability.",
  },
  {
    question: "What are the monthly membership charges?",
    answer:
      "The displayed monthly prices are ₹600, ₹900, ₹1,200 and ₹1,500 respectively. Please contact the library to confirm current pricing.",
  },
  {
    question: "Is the library open 24x7?",
    answer:
      "The library is advertised as offering 24x7 study access. Contact the library to confirm access arrangements for your selected plan.",
  },
  {
    question: "How can I join the library?",
    answer:
      "You can contact us through the Contact page or WhatsApp to enquire about membership and seat availability.",
  },
];

export default function Page() {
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

        <div className="membership-hero-art">
          <div className="membership-art-card">
            <div className="membership-art-icon">
              <Crown size={46} />
            </div>
            <h3>Invest in Your Goals</h3>
            <p>Your dedication deserves the right space.</p>
            <div className="membership-art-line" />
            <span>Vikramaditya Library</span>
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

        <div className="membership-plans-grid">
          {plans.map((plan) => {
            const Icon = plan.icon;

            return (
              <article
                className={`membership-plan-card ${
                  plan.popular ? "popular-plan" : ""
                }`}
                key={plan.name}
              >
                {plan.popular && (
                  <div className="membership-popular-badge">
                    Best Value
                  </div>
                )}

                <div className="membership-plan-icon">
                  <Icon size={35} strokeWidth={2.2} />
                </div>

                <h3>{plan.name}</h3>

                <p className="membership-plan-description">
                  {plan.description}
                </p>

                <div className="membership-price">
                  <span>₹</span>
                  {plan.price}
                  <small>/ Month</small>
                </div>

                <div className="membership-plan-divider" />

                <ul>
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <CheckCircle2 size={16} />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/contact"
                  className="membership-join-btn"
                >
                  Enquire Now <ArrowRight size={16} />
                </Link>
              </article>
            );
          })}
        </div>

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
            const Icon = benefit.icon;

            return (
              <div className="membership-benefit-card" key={benefit.title}>
                <div className="membership-benefit-icon">
                  <Icon size={28} />
                </div>

                <div>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="membership-comparison-section">
        <div className="membership-section-heading">
          <span>MAKE THE RIGHT CHOICE</span>
          <h2>Compare Membership Plans</h2>
          <div className="membership-underline center" />
          <p>Compare the available monthly membership options.</p>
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
              <tr>
                <td>6 Hours Plan</td>
                <td>₹600</td>
                <td>6 Hours</td>
                <td>
                  <Link href="/contact">Enquire →</Link>
                </td>
              </tr>

              <tr>
                <td>12 Hours Plan</td>
                <td>₹900</td>
                <td>12 Hours</td>
                <td>
                  <Link href="/contact">Enquire →</Link>
                </td>
              </tr>

              <tr className="membership-table-highlight">
                <td>Full Day Plan</td>
                <td>₹1,200</td>
                <td>Full Day</td>
                <td>
                  <Link href="/contact">Enquire →</Link>
                </td>
              </tr>

              <tr>
                <td>Premium Seat</td>
                <td>₹1,500</td>
                <td>Premium Option</td>
                <td>
                  <Link href="/contact">Enquire →</Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="membership-faq-section">
        <div className="membership-section-heading">
          <span>GOT QUESTIONS?</span>
          <h2>Frequently Asked Questions</h2>
          <div className="membership-underline center" />
        </div>

        <div className="membership-faq-list">
          {faqs.map((faq) => (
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