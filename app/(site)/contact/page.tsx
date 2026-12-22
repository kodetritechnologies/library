"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import {
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  ArrowRight,
  Send,
  Car,
  Clock,
  CheckCircle2,
} from "lucide-react";

import "./contact.css";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import { isValidEmail, type ValidationErrors } from "@/lib/settings-validation";

export default function Page() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateContactForm = (data: typeof formData): ValidationErrors => {
    const errs: ValidationErrors = {};
    const name = data.name.trim();
    const email = data.email.trim();
    const phone = data.phone.trim();
    const message = data.message.trim();

    if (!name) errs.name = "Full name is required.";
    else if (name.length < 2) errs.name = "Name must be at least 2 characters.";

    if (!email) errs.email = "Email address is required.";
    else if (!isValidEmail(email)) errs.email = "Enter a valid email address.";

    if (phone) {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        errs.phone = "Enter a valid phone number (10–15 digits).";
      }
    }

    if (!message) errs.message = "Message is required.";
    else if (message.length < 10) errs.message = "Message must be at least 10 characters.";
    else if (message.length > 1000) errs.message = "Message cannot exceed 1000 characters.";

    return errs;
  };

  const errFor = (k: string) => (touched[k] && formErrors[k] ? formErrors[k] : "");

  const [siteInfo, setSiteInfo] = useState({
    phone: "+91 731 123 4567",
    whatsapp: "917311234567",
    email: "info@apnaabhyasindore.com",
    address: "Bhawarkua, Indore (M.P.)",
    timings: "Open 24x7",
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => {
        const d = j?.data || {};
        setSiteInfo((prev) => ({
          phone: d.phone || prev.phone,
          whatsapp: String(d.whatsapp || prev.whatsapp).replace(/\D/g, "") || prev.whatsapp,
          email: d.email || prev.email,
          address: d.address || prev.address,
          timings: d.timings || prev.timings,
        }));
      })
      .catch(() => {});
  }, []);

  const telHref = `tel:${siteInfo.phone.replace(/[^\d+]/g, "")}`;
  const whatsappLink = `https://wa.me/${siteInfo.whatsapp}`;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const next = {
      ...formData,
      [e.target.name]: e.target.value,
    };
    setFormData(next);
    setTouched((p) => ({ ...p, [e.target.name]: true }));
    setFormErrors(validateContactForm(next));
  };

  const handleBlur = (field: string) => {
    setTouched((p) => ({ ...p, [field]: true }));
    setFormErrors(validateContactForm(formData));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = validateContactForm(formData);
    setTouched({ name: true, email: true, phone: true, subject: true, message: true });
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Failed to send message.");
      } else {
        setSubmitted(true);
        setFormErrors({});
        setTouched({});
        notifySuccess(data.message || "Enquiry submitted successfully!");
        setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="contact-page">


      <section className="contact-hero">

        <div className="contact-hero-content">

          <span className="contact-eyebrow">
            GET IN TOUCH
          </span>

          <h1>Contact Us</h1>

          <div className="contact-underline" />

          <p>
            Have questions? We&apos;re here to help!
            <br />
            Reach out to us anytime.
          </p>

          <a href="#contact-form" className="contact-primary-btn">
            Drop a Message
            <ArrowRight size={17} />
          </a>

        </div>

        <div className="contact-hero-image">

          <Image
            src="/images/contact-hero.webp"
            alt="Apna Abhyas Indore desk and books"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

        </div>

      </section>


      <section className="contact-info-grid">

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteInfo.address)}`}
          target="_blank"
          rel="noreferrer"
          className="contact-info-card"
        >
          <MapPin size={35} />

          <h3>Our Location</h3>

          <p>{siteInfo.address}</p>
          <span>{siteInfo.timings}</span>
        </a>

        <a
          href={telHref}
          className="contact-info-card"
        >
          <Phone size={35} />

          <h3>Call Us</h3>

          <p>{siteInfo.phone}</p>
          <span>(Mon - Sun, 24x7)</span>
        </a>

        <a
          href={`mailto:${siteInfo.email}`}
          className="contact-info-card"
        >
          <Mail size={35} />

          <h3>Email Us</h3>

          <p>{siteInfo.email}</p>
          <span>We reply soon</span>
        </a>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="contact-info-card"
        >
          <MessageCircle size={35} />

          <h3>WhatsApp</h3>

          <p>{siteInfo.phone}</p>
          <span>Chat with us</span>
        </a>

      </section>


      <section className="contact-main-section">


        <div className="contact-location-section">

          <span className="contact-eyebrow">
            VISIT OUR LIBRARY
          </span>

          <h2>Find Us Easily</h2>

          <div className="contact-underline" />

          <p>
            Our library is conveniently located
            in the heart of Indore.
          </p>

          <div className="contact-map-card">

            <iframe
              title={`${siteInfo.address} Map`}
              src={`https://maps.google.com/maps?q=${encodeURIComponent(siteInfo.address)}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />

          </div>

          <div className="contact-directions">

            <Car size={30} />

            <div>
              <h3>Quick Directions</h3>

              <p>
                Located in the Bhawarkua area,
                with easy access from different
                parts of Indore.
              </p>
            </div>

          </div>

          <div className="contact-timing">
            <Clock size={19} />
            <span>Study Access – {siteInfo.timings}</span>
          </div>

        </div>


        <div className="contact-form-wrapper" id="contact-form">

          <div className="contact-form-heading">

            <span className="contact-eyebrow">
              SEND US A MESSAGE
            </span>

            <h2>Let&apos;s Connect</h2>

            <div className="contact-underline center" />

            <p>
              Fill out the form below and we&apos;ll get back to you shortly.
            </p>

          </div>

          {submitted ? (

            <div className="contact-success">

              <CheckCircle2 size={55} />

              <h3>Thank You!</h3>

              <p>
                Your enquiry has been submitted successfully. Our team will
                contact you shortly on your phone or email.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setFormData({
                    name: "",
                    email: "",
                    phone: "",
                    subject: "",
                    message: "",
                  });
                }}
              >
                Send Another Message
              </button>

            </div>

          ) : (

            <form
              className="contact-form"
              onSubmit={handleSubmit}
              noValidate
            >

              <div className="contact-form-grid">

                <div className="contact-field">
                  <label htmlFor="contact-name">
                    Full Name <span>*</span>
                  </label>

                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={() => handleBlur("name")}
                    style={errFor("name") ? { borderColor: "#b91c1c" } : undefined}
                  />
                  {errFor("name") && (
                    <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                      {errFor("name")}
                    </span>
                  )}
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-email">
                    Email Address <span>*</span>
                  </label>

                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={() => handleBlur("email")}
                    style={errFor("email") ? { borderColor: "#b91c1c" } : undefined}
                  />
                  {errFor("email") && (
                    <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                      {errFor("email")}
                    </span>
                  )}
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-phone">
                    Phone Number
                  </label>

                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={() => handleBlur("phone")}
                    style={errFor("phone") ? { borderColor: "#b91c1c" } : undefined}
                  />
                  {errFor("phone") && (
                    <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                      {errFor("phone")}
                    </span>
                  )}
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-subject">
                    Subject
                  </label>

                  <select
                    id="contact-subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                  >
                    <option value="">Select Subject</option>
                    <option value="Membership Enquiry">
                      Membership Enquiry
                    </option>
                    <option value="Facilities">
                      Facilities
                    </option>
                    <option value="Pricing">
                      Pricing & Plans
                    </option>
                    <option value="General Enquiry">
                      General Enquiry
                    </option>
                  </select>
                </div>

              </div>

              <div className="contact-field contact-message-field">

                <label
                  htmlFor="contact-message"
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <span>
                    Your Message <span>*</span>
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#7c6252", fontWeight: 500 }}>
                    {formData.message.trim().length} / 1000
                  </span>
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  placeholder="Type your message here (minimum 10 characters)..."
                  rows={6}
                  maxLength={1000}
                  value={formData.message}
                  onChange={handleChange}
                  onBlur={() => handleBlur("message")}
                  style={errFor("message") ? { borderColor: "#b91c1c" } : undefined}
                />
                {errFor("message") && (
                  <span style={{ color: "#b91c1c", fontSize: "0.78rem", marginTop: 4, display: "block" }}>
                    {errFor("message")}
                  </span>
                )}

              </div>

              <button
                type="submit"
                className="contact-submit-btn"
                disabled={submitting}
              >
                <Send size={19} />
                {submitting ? "Sending..." : "Send Message"}
                <ArrowRight size={17} />
              </button>

            </form>

          )}

        </div>

      </section>


      <section className="contact-cta">

        <div className="contact-cta-icon">
          <MessageCircle size={48} />
        </div>

        <div className="contact-cta-content">

          <h2>We&apos;re Always Here to Help!</h2>

          <p>
            For any queries, feel free to contact us.
          </p>

        </div>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="contact-cta-btn"
        >
          Contact Us
          <ArrowRight size={17} />
        </a>

      </section>

    </main>
  );
}