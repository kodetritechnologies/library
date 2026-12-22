import Image from "next/image";
import {
  Armchair,
  BookOpen,
  Clock,
  Coffee,
  GlassWater,
  LampDesk,
  Lock,
  Plug,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Users,
  VolumeX,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Facility from "@/lib/db/models/Facility";

const FACILITY_ICONS: Record<string, LucideIcon> = {
  Clock,
  Snowflake,
  Wifi,
  Armchair,
  LampDesk,
  BookOpen,
  VolumeX,
  Plug,
  Zap,
  Users,
  Lock,
  GlassWater,
  Coffee,
  ShieldCheck,
  Sparkles,
};

export default async function AboutSection() {
  await dbConnect();
  await ensureSeeded();

  const facilities = await Facility.find({ isActive: true, deletedAt: null })
    .sort({ createdAt: 1 })
    .lean();

  return (
    <section className="about-section">
      <div className="about-wrapper">
        <div className="about-card">
          <div className="about-content">
            <h2 className="script-heading">About Our Library</h2>
            <span className="heading-underline" />

            <p>
              Apna Abhyas Indore is a premium study space in the heart of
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
              src="/images/about-illustration-clean.webp"
              alt="Student studying at Apna Abhyas Indore"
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
            {facilities.map((facility) => {
              const Icon = FACILITY_ICONS[facility.icon || "Sparkles"] || Sparkles;
              return (
                <div className="facility-item" key={String(facility._id)}>
                  <Icon className="facility-icon" strokeWidth={2} />
                  <p>
                    <span>{facility.name}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
