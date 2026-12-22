import Image from "next/image";
import Link from "next/link";
import { HiSparkles } from "react-icons/hi2";

import {
  Clock,
  Armchair,
  Snowflake,
  Wifi,
  Users,
  Target,
  Eye,
  Star,
  Trophy,
  ArrowRight,
  Megaphone,
} from "lucide-react";

import "./about.css";

const facilities = [
  {
    icon: Clock,
    title: "24x7 Access",
    description: "Study anytime,\nday or night",
  },
  {
    icon: Armchair,
    title: "Comfortable Seating",
    description: "Spacious & ergonomic\nstudy desks",
  },
  {
    icon: Snowflake,
    title: "AC Environment",
    description: "Cool and peaceful\natmosphere",
  },
  {
    icon: Wifi,
    title: "High-Speed Wi-Fi",
    description: "Stay connected\nfor better learning",
  },
  {
    icon: Users,
    title: "Student Friendly",
    description: "A supportive\nstudy community",
  },
];

const highlights = [
  {
    icon: Users,
    number: "500+",
    label: "Happy Students",
  },
  {
    icon: Clock,
    number: "24x7",
    label: "Access",
  },
  {
    icon: Star,
    number: "4.8/5",
    label: "Student Rating",
  },
  {
    icon: Trophy,
    number: "100%",
    label: "Focus Guaranteed",
  },
];

export default function Page() {
  return (
    <main className="about-page">


      <section className="about-hero">

        <div className="about-hero-content">

          <h1>
            A Place Where
            <span>Focus Meets Success</span>
          </h1>

          <div className="about-underline" />

          <p>
            Apna Abhyas Indore is a premium study space
            in the heart of Indore, designed to help students
            achieve their goals with the right environment,
            resources and support.
          </p>

          <Link href="/facilities" className="about-primary-btn">
            Explore Our Library
            <ArrowRight size={17} />
          </Link>

        </div>

        <div className="about-hero-image">

          <div className="about-image-decoration top">
            <span />
            <span />
            <span />
          </div>

          <Image
            src="/images/about-hero.webp"
            alt="Students studying in Apna Abhyas Indore"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

          <div className="about-image-decoration bottom">
            <span />
            <span />
            <span />
          </div>

        </div>

      </section>


      <section className="about-story">

        <div className="about-story-image">

          <Image
            src="/images/about-building.webp"
            alt="Apna Abhyas Indore building"
            fill
            sizes="(max-width: 768px) 100vw, 35vw"
          />

        </div>

        <div className="about-story-content">

          <h2>Our Story</h2>

          <div className="about-underline" />

          <p>
            Apna Abhyas Indore was founded with a simple
            vision — to provide a peaceful, well-equipped
            and inspiring space for students in Indore.
          </p>

          <p>
            Over the years, it has become a trusted destination
            for aspirants preparing for competitive exams,
            college studies and personal growth.
          </p>

          <Link href="/facilities" className="about-primary-btn">
            Know More About Us
            <ArrowRight size={17} />
          </Link>

        </div>

        <div className="about-story-decoration">
          <span>
            <HiSparkles />
          </span>
        </div>

      </section>


      <section className="about-why">

        <div className="about-section-heading">

          <h2>Why Choose Us?</h2>

          <div className="about-underline" />

        </div>

        <div className="about-facilities-grid">

          {facilities.map((facility) => {
            const Icon = facility.icon;

            return (
              <div className="about-facility-card" key={facility.title}>

                <Icon size={42} strokeWidth={2.2} />

                <h3>{facility.title}</h3>

                <p>{facility.description}</p>

              </div>
            );
          })}

        </div>

      </section>


      <section className="about-mission">

        <div className="about-mission-content">

          <h2>Our Mission & Vision</h2>

          <div className="about-underline" />

          <div className="about-mission-grid">

            <div className="about-mission-item">

              <Target size={34} />

              <div>
                <h3>Our Mission</h3>

                <p>
                  To provide a dedicated and inspiring study
                  environment that helps every student reach
                  their full potential.
                </p>
              </div>

            </div>

            <div className="about-mission-item">

              <Eye size={34} />

              <div>
                <h3>Our Vision</h3>

                <p>
                  To be Indore&apos;s most trusted and preferred
                  study library for learners of all kinds.
                </p>
              </div>

            </div>

          </div>

        </div>

        <div className="about-mission-image">

          <Image
            src="/images/about-student.webp"
            alt="Student focused on studying"
            fill
            sizes="(max-width: 768px) 100vw, 45vw"
          />

        </div>

      </section>


      <section className="about-highlights">

        <div className="about-section-heading">

          <h2>Library Highlights</h2>

          <div className="about-underline" />

        </div>

        <div className="about-highlights-grid">

          {highlights.map((item) => {
            const Icon = item.icon;

            return (
              <div className="about-highlight-item" key={item.label}>

                <Icon size={37} fill={item.label === "Student Rating" ? "currentColor" : "none"} />

                <strong>{item.number}</strong>

                <span>{item.label}</span>

              </div>
            );
          })}

        </div>

      </section>


      <section className="about-cta">

        <div className="about-cta-icon">
          <Megaphone size={65} strokeWidth={1.5} />
        </div>

        <div className="about-cta-content">

          <h2>Join Our Library Today!</h2>

          <p>
            Be a part of Indore&apos;s most loved study space
          </p>

        </div>

        <Link href="/contact" className="about-cta-btn">
          Contact Us
          <ArrowRight size={18} />
        </Link>

      </section>

    </main>
  );
}