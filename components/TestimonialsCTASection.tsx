"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperInstance } from "swiper";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";

import "swiper/css";

interface ReviewItem {
  _id?: string;
  name: string;
  role: string;
  message: string;
  rating: number;
  image?: string;
}

const fallbackTestimonials: ReviewItem[] = [
  {
    name: "Ankit Sharma",
    role: "MPPSC Aspirant",
    message:
      "Apna Abhyas Indore offers a remarkably peaceful environment. One of the best study spaces in Indore!",
    rating: 5,
    image: "/images/user.webp",
  },
];

export default function TestimonialsCTASection() {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [testimonials, setTestimonials] =
    useState<ReviewItem[]>(fallbackTestimonials);

  useEffect(() => {
    let active = true;
    fetch("/api/testimonials?status=approved&count=10")
      .then((res) => res.json())
      .then((res) => {
        const docs = res?.data?.data;
        if (active && Array.isArray(docs) && docs.length > 0) {
          setTestimonials(docs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="testimonial-cta-section">
      <div className="testimonial-cta-container">
        {/* TESTIMONIAL SLIDER */}
        <div className="testimonial-panel">
          <div className="testimonial-panel-head">
            <span className="section-eyebrow">Student Reviews</span>
            <div className="testimonial-controls">
              <button
                type="button"
                className="slider-circle-btn"
                aria-label="Previous testimonial"
                onClick={() => swiper?.slidePrev()}
              >
                <ChevronLeft size={16} strokeWidth={2} />
              </button>

              <button
                type="button"
                className="slider-circle-btn"
                aria-label="Next testimonial"
                onClick={() => swiper?.slideNext()}
              >
                <ChevronRight size={16} strokeWidth={2} />
              </button>
            </div>
          </div>

          <Swiper
            modules={[Autoplay]}
            onSwiper={setSwiper}
            loop={testimonials.length > 1}
            autoplay={{
              delay: 4500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            speed={600}
            slidesPerView={1}
          >
            {testimonials.map((testimonial, index) => (
              <SwiperSlide key={testimonial._id || `${testimonial.name}-${index}`}>
                <div className="testimonial-slide">
                  <div className="testimonial-stars" aria-label={`${testimonial.rating || 5} out of 5 stars`}>
                    {Array.from({ length: testimonial.rating || 5 }).map(
                      (_, i) => (
                        <Star key={i} size={15} fill="currentColor" strokeWidth={1.5} />
                      )
                    )}
                  </div>

                  <blockquote>“{testimonial.message}”</blockquote>

                  <div className="testimonial-author-row">
                    <div className="testimonial-avatar">
                      <Image
                        src={testimonial.image || "/images/user.webp"}
                        alt={testimonial.name}
                        fill
                        sizes="44px"
                      />
                    </div>
                    <div className="testimonial-author-meta">
                      <strong>{testimonial.name}</strong>
                      <span>{testimonial.role}</span>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* JOIN CTA */}
        <div className="join-cta-panel">
          <span className="join-cta-eyebrow">Reserve Your Desk</span>
          <h2>Ready to start studying in peace?</h2>
          <p>
            Pick your seat online, choose a morning, afternoon, evening, or full-day
            shift, and begin right away.
          </p>

          <Link href="/seats" className="join-cta-button">
            <span>Book Your Seat</span>
            <ArrowRight size={16} strokeWidth={2.2} />
          </Link>
        </div>
      </div>
    </section>
  );
}
