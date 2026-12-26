import Image from "next/image";
import Link from "next/link";
import {
  Armchair,
  ArrowRight,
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
            <span className="section-eyebrow">About Us</span>
            <h2 className="section-heading">Built for serious self-study</h2>

            <p>
              Located in Bhawarkua, Indore, Apna Abhyas is a quiet reading hall
              for MPPSC, UPSC, NEET, CA, and college aspirants. Comfortable
              reserved desks, reliable power backup, and a calm peer environment
              help you stay consistent every day.
            </p>

            <Link href="/about" className="about-button">
              <span>Read more about us</span>
              <ArrowRight size={15} strokeWidth={2.2} />
            </Link>
          </div>

          <div className="about-illustration">
            <Image
              src="/images/about-illustration-clean.webp"
              alt="Student studying at Apna Abhyas Indore"
              fill
              sizes="(max-width: 900px) 100vw, 40vw"
            />
          </div>
        </div>

        <div className="facilities">
          <div className="facilities-head">
            <span className="section-eyebrow">Amenities</span>
            <h2 className="section-heading">Included with every seat</h2>
          </div>

          <div className="facilities-grid">
            {facilities.map((facility) => {
              const Icon = FACILITY_ICONS[facility.icon || "Sparkles"] || Sparkles;
              return (
                <div className="facility-item" key={String(facility._id)}>
                  <Icon className="facility-icon" size={20} strokeWidth={1.75} />
                  <p>{facility.name}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
