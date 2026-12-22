import Image from "next/image";
import Link from "next/link";
import {
  LuArmchair,
  LuBookOpen,
  LuClock,
  LuCoffee,
  LuLampDesk,
  LuLock,
  LuMapPin,
  LuPlug,
  LuShieldCheck,
  LuSmile,
  LuSnowflake,
  LuSparkles,
  LuUsers,
  LuVolumeX,
  LuWifi,
  LuZap,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Facility from "@/lib/db/models/Facility";
import Setting from "@/lib/db/models/Setting";

const HERO_ICONS: Record<string, IconType> = {
  Clock: LuClock,
  Snowflake: LuSnowflake,
  Wifi: LuWifi,
  Armchair: LuArmchair,
  LampDesk: LuLampDesk,
  BookOpen: LuBookOpen,
  VolumeX: LuVolumeX,
  Plug: LuPlug,
  Zap: LuZap,
  Users: LuUsers,
  Lock: LuLock,
  Coffee: LuCoffee,
  ShieldCheck: LuShieldCheck,
  Sparkles: LuSparkles,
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
    info.heroTagline || "Stay focused — we'll take care of the rest!";
  const heroImage = info.heroImage || "/images/hero-studyhall-clean.webp";
  const libraryName = info.libraryName || "Apna Abhyas Indore";

  return (
    <section className="hero-section">
      <div className="hero-container">
        {/* Left Content */}
        <div className="hero-content">
          <div className="hero-heading-wrap">
            <h1>
              {heroHeading}
              <span>{heroSubheading}</span>
            </h1>

            <div className="hero-decoration">
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="hero-underline" />

          <p className="hero-tagline">
            {heroTagline}{" "}
            <span style={{ display: "inline-flex", verticalAlign: "middle" }}>
              <LuSmile />
            </span>
          </p>

          {/* Dynamic Facilities Highlights */}
          <div className="hero-highlights">
            {facilities.map((item) => {
              const Icon = HERO_ICONS[item.icon || "Sparkles"] || LuSparkles;
              return (
                <div className="hero-highlight" key={String(item._id)}>
                  <Icon className="highlight-icon" strokeWidth={2.2} />
                  <p>{item.name}</p>
                </div>
              );
            })}
          </div>

          <Link href="/facilities" className="hero-button">
            Explore Our Library <span>→</span>
          </Link>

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
            src={heroImage}
            alt={`${libraryName} Study Hall`}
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
            <span style={{ display: "inline-flex", verticalAlign: "middle" }}>
              <LuMapPin />
            </span>{" "}
            {locationLabel}
          </div>
        </div>
      </div>
    </section>
  );
}
