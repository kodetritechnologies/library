import Image from "next/image";
import {
  Snowflake,
  Wifi,
  LampDesk,
  Zap,
  Lock,
  GlassWater,
} from "lucide-react";

const facilities = [
  { icon: Snowflake, label: ["AC", "Environment"] },
  { icon: Wifi, label: ["High-Speed", "Wi-Fi"] },
  { icon: LampDesk, label: ["Individual", "Study Desks"] },
  { icon: Zap, label: ["Power Backup"] },
  { icon: Lock, label: ["Secure", "Locker"] },
  { icon: GlassWater, label: ["Drinking", "Water"] },
];

export default function AboutSection() {
  return (
    <section className="about-section">
      <div className="about-wrapper">

        <div className="about-card">
          <div className="about-content">
            <h2 className="script-heading">About Our Library</h2>
            <span className="heading-underline" />

            <p>
              Vikramaditya Library is a premium study space in the heart of
              Indore, designed for serious students. Whether you&apos;re
              preparing for competitive exams, college studies or personal
              growth — our library is your perfect study partner.
            </p>

            <a href="/about" className="about-button">
              Know More <span>→</span>
            </a>
          </div>

          <div className="about-illustration">
            <Image
              src="/images/about-illustration.jpg"
              alt="Student studying at Vikramaditya Library"
              fill
              sizes="(max-width: 768px) 100vw, 40vw"
              priority
            />
          </div>
        </div>

        <div className="facilities">
          <h2 className="script-heading facilities-title">Our Facilities</h2>
          <span className="heading-underline facilities-underline" />

          <div className="facilities-grid">
            {facilities.map(({ icon: Icon, label }) => (
              <div className="facility-item" key={label.join(" ")}>
                <Icon className="facility-icon" strokeWidth={2} />
                <p>
                  {label.map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}