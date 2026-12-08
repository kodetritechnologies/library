"use client";

import { useState } from "react";
import Link from "next/link";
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

export default function Page() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  const phoneNumber = "YOUR_WHATSAPP_NUMBER";
  const whatsappLink = `https://wa.me/${phoneNumber}`;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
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
            Have questions? We're here to help!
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
            src="/images/about-illustration.jpg"
            alt="Vikramaditya Library"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />

        </div>

      </section>


      <section className="contact-info-grid">

        <a
          href="https://www.google.com/maps/search/?api=1&query=Bhawarkua+Indore+India"
          target="_blank"
          rel="noreferrer"
          className="contact-info-card"
        >
          <MapPin size={35} />

          <h3>Our Location</h3>

          <p>Bhawarkua, Indore (M.P.)</p>
          <span>Visit Our Library</span>
        </a>

        <a
          href="tel:YOUR_PHONE_NUMBER"
          className="contact-info-card"
        >
          <Phone size={35} />

          <h3>Call Us</h3>

          <p>Contact Our Team</p>
          <span>We're happy to help</span>
        </a>

        <a
          href="mailto:YOUR_EMAIL_ADDRESS"
          className="contact-info-card"
        >
          <Mail size={35} />

          <h3>Email Us</h3>

          <p>Send Your Enquiry</p>
          <span>We'll get back to you</span>
        </a>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="contact-info-card"
        >
          <MessageCircle size={35} />

          <h3>WhatsApp</h3>

          <p>Chat With Us</p>
          <span>Quick assistance</span>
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
              title="Bhawarkua Indore Map"
              src="https://maps.google.com/maps?q=Bhawarkua%2C%20Indore%2C%20India&t=&z=14&ie=UTF8&iwloc=&output=embed"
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
            <span>Study Access – 24x7</span>
          </div>

        </div>


        <div className="contact-form-wrapper" id="contact-form">

          <div className="contact-form-heading">

            <span className="contact-eyebrow">
              SEND US A MESSAGE
            </span>

            <h2>Let's Connect</h2>

            <div className="contact-underline center" />

            <p>
              Fill out the form below and we'll get back to you shortly.
            </p>

          </div>

          {submitted ? (

            <div className="contact-success">

              <CheckCircle2 size={55} />

              <h3>Thank You!</h3>

              <p>
                Your message form is complete.
                Please connect the contact API to receive enquiries.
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
                    required
                  />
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
                    required
                  />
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
                  />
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

                <label htmlFor="contact-message">
                  Your Message <span>*</span>
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  placeholder="Type your message here..."
                  rows={6}
                  value={formData.message}
                  onChange={handleChange}
                  required
                />

              </div>

              <button
                type="submit"
                className="contact-submit-btn"
              >
                <Send size={19} />
                Send Message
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

          <h2>We're Always Here to Help!</h2>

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