"use client";

import { useEffect, useState } from "react";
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
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  isValidEmail,
  validateReviewItem,
  type ValidationErrors,
} from "@/lib/settings-validation";

interface ReviewItem {
  id: string;
  name: string;
  role: string;
  image?: string;
  rating: number;
  message: string;
  initial: string;
}

const filters = ["All Reviews", "5 Star", "4 Star", "3 Star"];
const REVIEWS_PER_PAGE = 6;

export default function Page() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [studentCategories, setStudentCategories] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState("All Reviews");
  const [page, setPage] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [totalApproved, setTotalApproved] = useState(0);
  const [dbAvgRating, setDbAvgRating] = useState("5.0");
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [rating, setRating] = useState(5);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loggedUser, setLoggedUser] = useState<{
    name: string;
    email: string;
    avatar?: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
    message: "",
  });
  const [formErrors, setFormErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateForm = (
    data: { name: string; email: string; role: string; message: string },
    starRating: number
  ): ValidationErrors => {
    const effectiveName = loggedUser?.name || data.name.trim() || "Guest User";
    const errs = validateReviewItem({
      name: effectiveName,
      role: data.role,
      rating: starRating,
      message: data.message,
    });
    if (!loggedUser && data.name.trim() && data.name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters.";
    }
    if (data.email.trim() && !isValidEmail(data.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    return errs;
  };

  const errFor = (k: string) => (touched[k] && formErrors[k] ? formErrors[k] : "");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.user) {
          setLoggedUser({
            name: data.user.name || "",
            email: data.user.email || "",
            avatar: data.user.avatar || "",
          });
          setFormData((prev) => ({
            ...prev,
            name: data.user.name || prev.name,
            email: data.user.email || prev.email,
          }));
        }
      })
      .catch(() => {});

    fetch("/api/categories?type=review&active=true", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        const names: string[] = (json?.data || [])
          .map((c: { name?: string }) => String(c.name || "").trim())
          .filter(Boolean);
        setStudentCategories(names);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const mapReviewDocs = (
    docs: {
      _id: string;
      name: string;
      role?: string;
      image?: string;
      rating: number;
      message: string;
    }[]
  ): ReviewItem[] =>
    docs.map((d) => ({
      id: String(d._id),
      name: d.name,
      role: d.role || "Student",
      image: d.image || "",
      rating: d.rating || 5,
      message: d.message,
      initial: (d.name || "S").charAt(0).toUpperCase(),
    }));

  // Fetch paginated reviews when filter changes
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      status: "approved",
      page: "1",
      count: String(REVIEWS_PER_PAGE),
    });
    if (activeFilter !== "All Reviews") {
      params.set("rating", String(Number(activeFilter.charAt(0))));
    }

    fetch(`/api/testimonials?${params.toString()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((res) => {
        if (!active) return;
        const docs = res?.data?.data || [];
        setReviews(mapReviewDocs(docs));
        setPage(1);
        setTotalFiltered(Number(res?.data?.totalData ?? docs.length));
        if (res?.data?.summary) {
          setTotalApproved(Number(res.data.summary.totalApproved || 0));
          setDbAvgRating(String(res.data.summary.avgRating || "5.0"));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [activeFilter]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        status: "approved",
        page: String(nextPage),
        count: String(REVIEWS_PER_PAGE),
      });
      if (activeFilter !== "All Reviews") {
        params.set("rating", String(Number(activeFilter.charAt(0))));
      }
      const res = await fetch(`/api/testimonials?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      const docs = json?.data?.data || [];
      setReviews((prev) => [...prev, ...mapReviewDocs(docs)]);
      setPage(nextPage);
      setTotalFiltered(Number(json?.data?.totalData ?? totalFiltered));
    } catch {
      notifyError("Failed to load more reviews.");
    } finally {
      setLoadingMore(false);
    }
  };

  const avgRating = dbAvgRating;
  const filteredReviews = reviews;
  const hasMore = reviews.length < totalFiltered;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = validateForm(formData, rating);
    setTouched({ name: true, email: true, role: true, message: true, rating: true });
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        name: loggedUser?.name || formData.name.trim() || "Guest User",
        email: loggedUser?.email || formData.email.trim(),
        image: loggedUser?.avatar || undefined,
        rating,
      };
      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubmitted(true);
        setFormErrors({});
        setTouched({});
        notifySuccess(data.message || "Review submitted!");
        setFormData({
          name: loggedUser?.name || "",
          email: loggedUser?.email || "",
          role: "",
          message: "",
        });
      } else {
        if (data.errors) setFormErrors(data.errors);
        notifyError(data.message || "Failed to submit review.");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
            Every student&apos;s journey matters to us.
            Read what our students say about their
            learning experience at Apna Abhyas Indore.
          </p>

          <div className="reviews-hero-rating">
            <div className="reviews-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} size={19} fill="currentColor" />
              ))}
            </div>

            <strong>{avgRating}/5</strong>
            <span>Student Satisfaction</span>
          </div>

          <button
            type="button"
            className="reviews-primary-btn"
            onClick={() => {
              document
                .getElementById("write-review")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Write a Review
            <ArrowRight size={17} />
          </button>

        </div>

        <div className="reviews-hero-image">

          <Image
            src="/images/reviews-hero.jpg"
            alt="Student studying at Apna Abhyas Indore"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

          <div className="reviews-image-badge">
            <Star size={21} fill="currentColor" />
            <div>
              <strong>{avgRating}/5</strong>
              <span>Happy Students</span>
            </div>
          </div>

        </div>

      </section>


      <section className="reviews-stats">

        <div className="reviews-stat-item">
          <Users size={34} />
          <div>
            <strong>{totalApproved > 0 ? `${totalApproved}+` : "—"}</strong>
            <span>Verified Reviews</span>
          </div>
        </div>

        <div className="reviews-stat-item">
          <Star size={34} fill="currentColor" />
          <div>
            <strong>{avgRating}/5</strong>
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
                &ldquo;{review.message}&rdquo;
              </p>

              <div className="review-author">

                <div
                  className="review-avatar"
                  style={review.image ? { overflow: "hidden", padding: 0 } : undefined}
                >
                  {review.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={review.image}
                      alt={review.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    review.initial
                  )}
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

        {loadingReviews ? (
          <div className="reviews-empty">Loading reviews...</div>
        ) : filteredReviews.length === 0 ? (
          <div className="reviews-empty">
            No reviews found for this rating.
          </div>
        ) : null}

        {!loadingReviews && hasMore && (
          <div style={{ display: "flex", justifyContent: "center", marginTop: 28 }}>
            <button
              type="button"
              className="reviews-primary-btn"
              disabled={loadingMore}
              onClick={handleLoadMore}
            >
              {loadingMore
                ? "Loading..."
                : `Load More Reviews (${totalFiltered - reviews.length} more)`}
            </button>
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
                Thank you for sharing your experience! Your review has been
                submitted and will appear publicly once approved by our team.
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

            <form onSubmit={handleSubmit} className="write-review-form" noValidate>

              <h3>Write Your Review</h3>

              <p>
                {loggedUser
                  ? `Submitting as ${loggedUser.name}`
                  : "Submitting as Guest User (or enter your name below)."}
              </p>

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
                    Your Name {loggedUser ? "" : "(Optional)"}
                  </label>

                  <input
                    id="review-name"
                    type="text"
                    placeholder="Guest User"
                    readOnly={Boolean(loggedUser)}
                    value={formData.name}
                    style={errFor("name") ? { borderColor: "#b91c1c" } : undefined}
                    onChange={(e) => {
                      const next = { ...formData, name: e.target.value };
                      setFormData(next);
                      setTouched((p) => ({ ...p, name: true }));
                      setFormErrors(validateForm(next, rating));
                    }}
                    onBlur={() => {
                      setTouched((p) => ({ ...p, name: true }));
                      setFormErrors(validateForm(formData, rating));
                    }}
                  />
                  {errFor("name") && (
                    <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                      {errFor("name")}
                    </span>
                  )}
                </div>

                <div className="review-field">
                  <label htmlFor="review-email">
                    Email Address (Optional)
                  </label>

                  <input
                    id="review-email"
                    type="email"
                    placeholder="Enter your email"
                    readOnly={Boolean(loggedUser)}
                    value={formData.email}
                    style={errFor("email") ? { borderColor: "#b91c1c" } : undefined}
                    onChange={(e) => {
                      const next = { ...formData, email: e.target.value };
                      setFormData(next);
                      setTouched((p) => ({ ...p, email: true }));
                      setFormErrors(validateForm(next, rating));
                    }}
                    onBlur={() => {
                      setTouched((p) => ({ ...p, email: true }));
                      setFormErrors(validateForm(formData, rating));
                    }}
                  />
                  {errFor("email") && (
                    <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                      {errFor("email")}
                    </span>
                  )}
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
                    {studentCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="review-field">
                  <label
                    htmlFor="review-message"
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                  >
                    <span>Your Experience *</span>
                    <span style={{ fontSize: "0.72rem", color: "#7c6252", fontWeight: 500 }}>
                      {formData.message.trim().length} / 1000
                    </span>
                  </label>

                  <textarea
                    id="review-message"
                    rows={5}
                    maxLength={1000}
                    placeholder="Share your experience (minimum 10 characters)..."
                    value={formData.message}
                    style={errFor("message") ? { borderColor: "#b91c1c" } : undefined}
                    onChange={(e) => {
                      const next = { ...formData, message: e.target.value };
                      setFormData(next);
                      setTouched((p) => ({ ...p, message: true }));
                      setFormErrors(validateForm(next, rating));
                    }}
                    onBlur={() => {
                      setTouched((p) => ({ ...p, message: true }));
                      setFormErrors(validateForm(formData, rating));
                    }}
                  />
                  {errFor("message") && (
                    <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                      {errFor("message")}
                    </span>
                  )}
                </div>

              </div>

              <button type="submit" className="review-submit-btn" disabled={submitting}>
                <Send size={18} />
                {submitting ? "Submitting..." : "Submit Review"}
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