import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  Snowflake,
  Wifi,
  Armchair,
  BookOpen,
  VolumeX,
  Plug,
  Users,
} from "lucide-react";

import "./facilities.css";

const facilities = [
  {
    title: "24x7 Access",
    description: "Study anytime, day or night",
    icon: Clock,
  },
  {
    title: "AC Environment",
    description: "Stay cool and focused in all seasons",
    icon: Snowflake,
  },
  {
    title: "High-Speed Wi-Fi",
    description: "Connect and learn without limits",
    icon: Wifi,
  },
  {
    title: "Comfortable Seating",
    description: "Ergonomic seating for long study hours",
    icon: Armchair,
  },
  {
    title: "Vast Collection",
    description: "Access to a wide range of books and resources",
    icon: BookOpen,
  },
  {
    title: "Peaceful Atmosphere",
    description: "A distraction-free environment",
    icon: VolumeX,
  },
  {
    title: "Power Backup",
    description: "Uninterrupted study with backup power",
    icon: Plug,
  },
  {
    title: "Student Friendly",
    description: "A supportive community of fellow learners",
    icon: Users,
  },
];

const studySpaces = [
  {
    title: "Study Hall",
    image: "/images/Facilities/facility-study-hall.jpg",
  },
  {
    title: "Comfortable Lounge",
    image: "/images/Facilities/facility-lounge.jpg",
  },
  {
    title: "Reading Room",
    image: "/images/Facilities/facility-reading-room.jpg",
  },
  {
    title: "Study Area",
    image: "/images/Facilities/facility-study-area.jpg",
  },
];

export default function Page() {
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
            src="/images/Facilities/facilities-hero.jpg"
            alt="Vikramaditya Library study hall"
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
            const Icon = facility.icon;

            return (
              <div className="facility-card" key={facility.title}>
                <Icon className="facility-icon" strokeWidth={2.5} />

                <h3>{facility.title}</h3>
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
            <div className="study-space-card" key={space.title}>
              <div className="study-space-image">
                <Image
                  src={space.image}
                  alt={space.title}
                  fill
                  sizes="(max-width: 600px) 100vw, 25vw"
                />
              </div>

              <h3>{space.title}</h3>
            </div>
          ))}
        </div>
      </section>

      <section className="facilities-cta">
        <div className="facilities-cta-message">
          <h2>Experience the Best Study Environment!</h2>
          <p>Join Vikramaditya Library Today</p>
        </div>

        <Link href="/contact" className="facilities-cta-button">
          Contact Us <span>→</span>
        </Link>
      </section>

    </main>
  );
}