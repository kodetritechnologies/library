"use client";

import Image from "next/image";
import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperInstance } from "swiper";
import {
  FaStar,
  FaBullhorn,
} from "react-icons/fa";

import "swiper/css";

const testimonials = [
  {
    name: "Ankit Sharma",
    role: "MPPSC Aspirant",
    review:
      "Vikramaditya Library ka environment bahut hi peaceful hai. Study karne ka best place in Indore!",
    image: "/images/user.jpg",
  },
  {
    name: "Student Review",
    role: "Competitive Exam Aspirant",
    review:
      "Yahan ka peaceful environment aur comfortable seating focused study ke liye bahut helpful hai.",
    image: "/images/user.jpg",
  },
  {
    name: "Student Review",
    role: "Library Member",
    review:
      "Library ki facilities aur study atmosphere kaafi achha hai. Preparation ke liye perfect place.",
    image: "/images/user.jpg",
  },
];

export default function TestimonialsCTASection() {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);

  return (
    <section className="testimonial-cta-section">
      <div className="testimonial-cta-container">

        {/* TESTIMONIAL SLIDER */}
        <div className="testimonial-panel">
          <Swiper
            modules={[Autoplay]}
            onSwiper={setSwiper}
            loop
            autoplay={{
              delay: 4000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            speed={600}
            slidesPerView={1}
          >
            {testimonials.map((testimonial, index) => (
              <SwiperSlide key={`${testimonial.name}-${index}`}>
                <div className="testimonial-slide">

                  <div className="testimonial-avatar">
                    <Image
                      src={testimonial.image}
                      alt={testimonial.name}
                      fill
                      sizes="90px"
                    />
                  </div>

                  <div className="testimonial-content">
                    <h2>What Our Students Say</h2>

                    <div className="testimonial-stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <FaStar key={i} />
                      ))}
                    </div>

                    <p>“{testimonial.review}”</p>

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
          <FaBullhorn className="join-cta-megaphone" />

          <div className="join-cta-text">
            <h2>Ready to Join?</h2>
            <p>Book Your Seat Today!</p>

            <a href="/contact" className="join-whatsapp-link">
              Or WhatsApp Us
              <Image
                src="/images/whatsapp.png"
                alt="WhatsApp"
                width={15}
                height={15}
              />
            </a>
          </div>

          <a href="/contact" className="join-cta-button">
            Contact Us <span>→</span>
          </a>
        </div>

      </div>
    </section>
  );
}