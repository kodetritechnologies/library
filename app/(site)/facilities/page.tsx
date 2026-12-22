import Image from "next/image";
import Link from "next/link";
import { Clock } from "lucide-react";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Facility from "@/lib/db/models/Facility";
import Gallery from "@/lib/db/models/Gallery";
import { getLucideIcon } from "@/lib/icons";

import "./facilities.css";

export const dynamic = "force-dynamic";

export default async function Page() {
  await dbConnect();
  await ensureSeeded();

  const [facilities, studySpaces] = await Promise.all([
    Facility.find({ isActive: true, deletedAt: null })
      .sort({ createdAt: 1 })
      .lean(),
    Gallery.find({ isActive: true, deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
  ]);

  return (
    <main className="facilities-page">

      <section className="facilities-hero">
        <div className="facilities-hero-content">
          <h1>Our Facilities</h1>
          <div className="facilities-underline" />

          <p>
            Modern infrastructure and a peaceful environment
            to help you study better and achieve more.
          </p>

          <Link href="/contact" className="facilities-primary-btn">
            Explore Our Facilities <span>→</span>
          </Link>
        </div>

        <div className="facilities-hero-image">
          <Image
            src="/images/facilities/facilities-hero.webp"
            alt="Apna Abhyas Indore study hall"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />
        </div>
      </section>

      <section className="facilities-list-section">
        <div className="facilities-section-heading">
          <h2>Library Facilities</h2>
          <div className="facilities-underline center" />
          <p>
            Everything you need for a focused and productive
            study experience
          </p>
        </div>

        <div className="facilities-grid">
          {facilities.map((facility) => {
            const Icon = getLucideIcon(facility.icon, Clock);

            return (
              <div className="facility-card" key={String(facility._id)}>
                <Icon className="facility-icon" strokeWidth={2.5} />

                <h3>{facility.name}</h3>
                <p>{facility.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="study-spaces-section">
        <div className="facilities-section-heading">
          <h2>Our Study Spaces</h2>
          <div className="facilities-underline center" />
          <p>
            A glimpse of our well-designed study environment
          </p>
        </div>

        <div className="study-spaces-grid">
          {studySpaces.map((space) => (
            <div className="study-space-card" key={String(space._id)}>
              <div className="study-space-image">
                <Image
                  src={space.image}
                  alt={space.name}
                  fill
                  sizes="(max-width: 600px) 100vw, 25vw"
                />
              </div>

              <h3>{space.name}</h3>
            </div>
          ))}
        </div>
      </section>

      <section className="facilities-cta">
        <div className="facilities-cta-message">
          <h2>Experience the Best Study Environment!</h2>
          <p>Join Apna Abhyas Indore Today</p>
        </div>

        <Link href="/contact" className="facilities-cta-button">
          Contact Us <span>→</span>
        </Link>
      </section>

    </main>
  );
}