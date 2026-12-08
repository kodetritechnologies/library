import Image from "next/image";
import {
  FaClock,
  FaSun,
  FaCalendarAlt,
  FaCrown,
} from "react-icons/fa";

const plans = [
  {
    name: "6 Hours Plan",
    price: "₹600",
    icon: FaClock,
  },
  {
    name: "12 Hours Plan",
    price: "₹900",
    icon: FaSun,
  },
  {
    name: "Full Day Plan",
    price: "₹1,200",
    icon: FaCalendarAlt,
    featured: true,
  },
  {
    name: "Premium Seat",
    price: "₹1,500",
    icon: FaCrown,
  },
];

export default function MembershipSection() {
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

        {/* MEMBERSHIP CARDS */}
        <div className="membership-plans">
          {plans.map((plan) => {
            const Icon = plan.icon;

            return (
              <div
                className={`membership-card ${
                  plan.featured ? "featured" : ""
                }`}
                key={plan.name}
              >
                {plan.featured && (
                  <span className="best-value">
                    Best Value
                  </span>
                )}

                <Icon className="membership-icon" />

                <h3>{plan.name}</h3>

                <div className="membership-price">
                  <strong>{plan.price}</strong>
                  <span>/ Month</span>
                </div>

                <a
                  href="/contact"
                  className="membership-button"
                >
                  Join Now <span>→</span>
                </a>
              </div>
            );
          })}
        </div>

        {/* RIGHT ILLUSTRATION */}
        <div className="membership-art">
          <h2>
            Invest in
            <span>your Goals</span>
          </h2>

          <div className="membership-art-underline" />

          <Image
            src="/images/membership-palace-illustration.png"
            alt="Indore palace architectural illustration"
            fill
            sizes="(max-width: 768px) 100vw, 25vw"
          />
        </div>

      </div>
    </section>
  );
}