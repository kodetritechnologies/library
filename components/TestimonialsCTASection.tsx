"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperInstance } from "swiper";
import { FaStar, FaBullhorn } from "react-icons/fa";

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
          <Swiper
            modules={[Autoplay]}
            onSwiper={setSwiper}
            loop={testimonials.length > 1}
            autoplay={{
              delay: 4000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            speed={600}
            slidesPerView={1}
          >
            {testimonials.map((testimonial, index) => (
              <SwiperSlide key={testimonial._id || `${testimonial.name}-${index}`}>
                <div className="testimonial-slide">
                  <div className="testimonial-avatar">
                    <Image
                      src={testimonial.image || "/images/user.webp"}
                      alt={testimonial.name}
                      fill
                      sizes="90px"
                    />
                  </div>

                  <div className="testimonial-content">
                    <h2>What Our Students Say</h2>

                    <div className="testimonial-stars">
                      {Array.from({ length: testimonial.rating || 5 }).map(
                        (_, i) => (
                          <FaStar key={i} />
                        )
                      )}
                    </div>

                    <p>“{testimonial.message}”</p>

                    <div className="testimonial-author">
                      – {testimonial.name}, {testimonial.role}
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* PREVIOUS / NEXT */}
          <div className="testimonial-controls">
            <button
              type="button"
              aria-label="Previous testimonial"
              onClick={() => swiper?.slidePrev()}
            >
              ←
            </button>

            <button
              type="button"
              aria-label="Next testimonial"
              onClick={() => swiper?.slideNext()}
            >
              →
            </button>
          </div>
        </div>

        {/* JOIN CTA */}
        <div className="join-cta-panel">
          <div className="join-cta-left">
            <span className="join-cta-icon-wrap" aria-hidden="true">
              <FaBullhorn className="join-cta-megaphone" />
            </span>

            <div className="join-cta-text">
              <h2>Ready to Join?</h2>
              <p>Book Your Seat Today!</p>
            </div>
          </div>

          <Link href="/seats" className="join-cta-button">
            Join Now <span>→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
