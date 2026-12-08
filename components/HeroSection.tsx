import Image from "next/image";
import {
  LuSnowflake,
  LuWifi,
  LuArmchair,
  LuShieldCheck,
} from "react-icons/lu";

const highlights = [
  { icon: LuSnowflake, title: "AC", subtitle: "Hall" },
  { icon: LuWifi, title: "High-Speed", subtitle: "Wi-Fi" },
  { icon: LuArmchair, title: "Comfortable", subtitle: "Seating" },
  { icon: LuShieldCheck, title: "Safe &", subtitle: "Peaceful" },
];

export default function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-container">

        {/* Left Content */}
        <div className="hero-content">

          <div className="hero-heading-wrap">
            <h1>
              Indore ki Best
              <span>Study Library</span>
            </h1>

            <div className="hero-decoration">
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="hero-underline" />

          <p className="hero-tagline">
            Focus karo... Hum baaki sambhal lenge!
            <span>☺</span>
          </p>

          {/* Facilities */}
          <div className="hero-highlights">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <div className="hero-highlight" key={item.title}>
                  <Icon className="highlight-icon" strokeWidth={2.2} />

                  <p>
                    {item.title}
                    <br />
                    {item.subtitle}
                  </p>
                </div>
              );
            })}
          </div>

          <a href="/facilities" className="hero-button">
            Explore Our Library <span>→</span>
          </a>

          {/* Rajwada Style Illustration */}
          <div className="hero-monument" aria-hidden="true">
            <Image
              src="/images/indore-monument.svg"
              alt=""
              fill
              sizes="180px"
              priority
            />
          </div>
        </div>

        {/* Right Image */}
        <div className="hero-image">
          <Image
            src="/images/hero-studyhall-clean.jpg"
            alt="Vikramaditya Library Study Hall"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

          <div className="hero-dream-text">
            Dream Big...
            <br />
            Prepare Better...
            <span />
          </div>

          <div className="hero-location">
            <span>📍</span> Bhawarkua, Indore
          </div>
        </div>

      </div>
    </section>
  );
}