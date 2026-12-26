import Link from "next/link";
import {
  ArrowRight,
  MapPin,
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
  Coffee,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Facility from "@/lib/db/models/Facility";
import Setting from "@/lib/db/models/Setting";
import HeroPhotoStage from "./HeroPhotoStage";

const HERO_ICONS: Record<string, LucideIcon> = {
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
  Coffee,
  ShieldCheck,
  Sparkles,
};

function parseSettingMap(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) {
      out[row.slice(0, idx)] = row.slice(idx + 1);
    }
  }
  return out;
}

export default async function HeroSection() {
  await dbConnect();
  await ensureSeeded();

  const [facilities, settingDoc] = await Promise.all([
    Facility.find({ isActive: true, deletedAt: null })
      .sort({ createdAt: 1 })
      .limit(4)
      .lean(),
    Setting.findOne({ slug: "library_info" }).lean(),
  ]);

  const info = parseSettingMap(settingDoc?.items || []);
  const locationLabel = info.address
    ? info.address.split(",").slice(-2).join(",").trim() || info.address
    : "Bhawarkua, Indore";
  const heroHeading = info.heroHeading || "Indore's Best";
  const heroSubheading = info.heroSubheading || "Study Library";
  const heroTagline =
    info.heroTagline ||
    "Quiet, air-conditioned reading rooms built for long, distraction-free study hours.";
  const heroImage = info.heroImage || "/images/hero-studyhall-clean.webp";
  const libraryName = info.libraryName || "Apna Abhyas Indore";

  return (
    <section className="hero-section">
      <div className="hero-container">
        {/* Left Content */}
        <div className="hero-content">
          <div className="hero-eyebrow">
            <MapPin size={14} strokeWidth={2} />
            <span>{locationLabel}</span>
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>Open 24×7</span>
          </div>

          <h1>
            {heroHeading}
            <span>{heroSubheading}</span>
          </h1>

          <p className="hero-tagline">{heroTagline}</p>

          <div className="hero-actions">
            <Link href="/seats" className="hero-button">
              <span>Book a Seat</span>
              <ArrowRight size={16} strokeWidth={2.2} />
            </Link>
            <Link href="/facilities" className="hero-button-secondary">
              Explore Facilities
            </Link>
          </div>

          {/* Dynamic Facilities Highlights */}
          <div className="hero-highlights">
            {facilities.map((item) => {
              const Icon = HERO_ICONS[item.icon || "Sparkles"] || Sparkles;
              return (
                <div className="hero-highlight" key={String(item._id)}>
                  <Icon className="highlight-icon" size={18} strokeWidth={1.75} />
                  <p>{item.name}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Interactive 3D Real Photo Stage */}
        <div className="hero-media">
          <HeroPhotoStage
            src={heroImage}
            alt={`${libraryName} Study Hall`}
            locationLabel={locationLabel}
          />
        </div>
      </div>
    </section>
  );
}
