"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  Star,
  Quote,
  MessageSquare,
  ArrowRight,
  Send,
  Users,
  Clock,
  ThumbsUp,
  CheckCircle2,
} from "lucide-react";

import "./reviews.css";

const reviews = [
  {
    id: 1,
    name: "Ankit Sharma",
    role: "MPPSC Aspirant",
    rating: 5,
    date: "Student Review",
    message:
      "Vikramaditya Library ka environment bahut hi peaceful hai. Study karne ke liye best place in Indore!",
    initial: "A",
  },
  {
    id: 2,
    name: "Rahul Verma",
    role: "Competitive Exam Student",
    rating: 5,
    date: "Student Review",
    message:
      "Yahan ka environment bahut accha hai. Comfortable seating aur peaceful atmosphere ki wajah se focus bana rehta hai.",
    initial: "R",
  },
  {
    id: 3,
    name: "Priya Sharma",
    role: "College Student",
    rating: 5,
    date: "Student Review",
    message:
      "Library ka setup kaafi impressive hai. AC, Wi-Fi aur individual desks padhai ko comfortable bana dete hain.",
    initial: "P",
  },
  {
    id: 4,
    name: "Amit Patel",
    role: "UPSC Aspirant",
    rating: 4,
    date: "Student Review",
    message:
      "A peaceful place to study. Facilities achhi hain aur long study sessions ke liye comfortable environment hai.",
    initial: "A",
  },
  {
    id: 5,
    name: "Neha Jain",
    role: "CA Student",
    rating: 5,
    date: "Student Review",
    message:
      "Mujhe yahan ka disciplined environment bahut pasand hai. Personal study space hone se concentration achha rehta hai.",
    initial: "N",
  },
  {
    id: 6,
    name: "Vikas Singh",
    role: "Government Exam Aspirant",
    rating: 4,
    date: "Student Review",
    message:
      "Good study space with useful facilities. Overall experience kaafi achha raha.",
    initial: "V",
  },
];

const filters = ["All Reviews", "5 Star", "4 Star", "3 Star"];

export default function Page() {
  const [activeFilter, setActiveFilter] = useState("All Reviews");
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [submitted, setSubmitted] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
    message: "",
  });

  const filteredReviews = reviews.filter((review) => {
    if (activeFilter === "All Reviews") return true;

    return review.rating === Number(activeFilter.charAt(0));
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSubmitted(true);
  };

  return (
    <main className="reviews-page">


      <section className="reviews-hero">

        <div className="reviews-hero-content">

          <span className="reviews-eyebrow">
            REAL STORIES • REAL EXPERIENCES
          </span>

          <h1>
            What Our Students
            <span> Say About Us</span>
          </h1>

          <div className="reviews-underline" />

          <p>
            Every student's journey matters to us.
            Read what our students say about their
            learning experience at Vikramaditya Library.
          </p>

          <div className="reviews-hero-rating">
            <div className="reviews-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} size={19} fill="currentColor" />
              ))}
            </div>

            <strong>4.8/5</strong>
            <span>Student Satisfaction</span>
          </div>

          <button
            className="reviews-primary-btn"
            onClick={() => setShowForm(true)}
          >
            Write a Review
            <ArrowRight size={17} />
          </button>

        </div>

        <div className="reviews-hero-image">

          <Image
            src="/images/about-illustration.jpg"
            alt="Student studying at Vikramaditya Library"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

          <div className="reviews-image-badge">
            <Star size={21} fill="currentColor" />
            <div>
              <strong>4.8/5</strong>
              <span>Happy Students</span>
            </div>
          </div>

        </div>

      </section>


      <section className="reviews-stats">

        <div className="reviews-stat-item">
          <Users size={34} />
          <div>
            <strong>500+</strong>
            <span>Happy Students</span>
          </div>
        </div>

        <div className="reviews-stat-item">
          <Star size={34} fill="currentColor" />
          <div>
            <strong>4.8/5</strong>
            <span>Average Rating</span>
          </div>
        </div>

        <div className="reviews-stat-item">
          <MessageSquare size={34} />
          <div>
            <strong>100%</strong>
            <span>Student Focused</span>
          </div>
        </div>

        <div className="reviews-stat-item">
          <Clock size={34} />
          <div>
            <strong>24x7</strong>
            <span>Study Access</span>
          </div>
        </div>

      </section>


      <section className="reviews-main">

        <div className="reviews-section-heading">

          <span className="reviews-eyebrow">
            STUDENT EXPERIENCES
          </span>

          <h2>Words That Inspire Us</h2>

          <div className="reviews-underline center" />

          <p>
            Hear from students who make our library their
            second home.
          </p>

        </div>


        <div className="reviews-filters">

          {filters.map((filter) => (
            <button
              key={filter}
              className={`reviews-filter ${
                activeFilter === filter ? "active" : ""
              }`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}

        </div>


        <div className="reviews-grid">

          {filteredReviews.map((review) => (

            <article className="review-card" key={review.id}>

              <div className="review-card-top">

                <Quote size={30} />

                <div className="review-card-stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={15}
                      fill={star <= review.rating ? "currentColor" : "none"}
                    />
                  ))}
                </div>

              </div>

              <p className="review-message">
                "{review.message}"
              </p>

              <div className="review-author">

                <div className="review-avatar">
                  {review.initial}
                </div>

                <div className="review-author-info">
                  <h3>{review.name}</h3>
                  <span>{review.role}</span>
                </div>

                <div className="review-verified">
                  <CheckCircle2 size={16} />
                </div>

              </div>

            </article>

          ))}

        </div>

        {filteredReviews.length === 0 && (
          <div className="reviews-empty">
            No reviews found for this rating.
          </div>
        )}

      </section>


      <section className="write-review-section" id="write-review">

        <div className="write-review-intro">

          <span className="reviews-eyebrow">
            SHARE YOUR EXPERIENCE
          </span>

          <h2>Your Words Can Inspire Others!</h2>

          <div className="reviews-underline" />

          <p>
            Been studying with us? We would love to hear
            about your experience. Your feedback helps
            other students find their perfect study space.
          </p>

          <div className="write-review-benefit">
            <ThumbsUp size={23} />
            <span>Your feedback makes us better.</span>
          </div>

        </div>

        <div className="write-review-card">

          {submitted ? (

            <div className="review-success">

              <CheckCircle2 size={55} />

              <h3>Thank You!</h3>

              <p>
                Thank you for sharing your experience.
                Your review form has been submitted locally.
              </p>

              <button
                onClick={() => {
                  setSubmitted(false);
                  setFormData({
                    name: "",
                    email: "",
                    role: "",
                    message: "",
                  });
                  setRating(5);
                }}
              >
                Write Another Review
              </button>

            </div>

          ) : (

            <form onSubmit={handleSubmit} className="write-review-form">

              <h3>Write Your Review</h3>

              <p>Tell us about your library experience.</p>

              <div className="review-rating-input">

                <label>Your Rating</label>

                <div className="rating-select">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        size={29}
                        fill={star <= rating ? "#F4B51B" : "none"}
                        color={star <= rating ? "#F4B51B" : "#C7B6A6"}
                      />
                    </button>
                  ))}
                </div>

              </div>

              <div className="write-review-fields">

                <div className="review-field">
                  <label htmlFor="review-name">
                    Your Name *
                  </label>

                  <input
                    id="review-name"
                    type="text"
                    placeholder="Enter your name"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>

                <div className="review-field">
                  <label htmlFor="review-email">
                    Email Address *
                  </label>

                  <input
                    id="review-email"
                    type="email"
                    placeholder="Enter your email"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                </div>

                <div className="review-field">
                  <label htmlFor="review-role">
                    Student Category
                  </label>

                  <select
                    id="review-role"
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                  >
                    <option value="">Select Category</option>
                    <option value="School Student">School Student</option>
                    <option value="College Student">College Student</option>
                    <option value="Competitive Exam Aspirant">
                      Competitive Exam Aspirant
                    </option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="review-field">
                  <label htmlFor="review-message">
                    Your Experience *
                  </label>

                  <textarea
                    id="review-message"
                    rows={5}
                    placeholder="Share your experience..."
                    required
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                  />
                </div>

              </div>

              <button type="submit" className="review-submit-btn">
                <Send size={18} />
                Submit Review
                <ArrowRight size={17} />
              </button>

            </form>

          )}

        </div>

      </section>

     

      <section className="reviews-cta">

        <div className="reviews-cta-icon">
          <Star size={45} fill="currentColor" />
        </div>

        <div className="reviews-cta-content">

          <h2>Loved Your Experience?</h2>

          <p>
            Share your experience and help other students
            discover a better place to study.
          </p>

        </div>

        <Link href="/contact" className="reviews-cta-btn">
          Contact Us
          <ArrowRight size={17} />
        </Link>

      </section>

    </main>
  );
}