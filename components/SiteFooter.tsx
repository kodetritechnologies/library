import Image from "next/image";
import Link from "next/link";

import {
  MapPin,
  Clock,
} from "lucide-react";

import {
  FaInstagram,
  FaYoutube,
  FaWhatsapp,
  FaTelegramPlane,
} from "react-icons/fa";

export default function SiteFooter() {
  return (
    <footer className="site-footer">

      <div className="footer-main">

        <div className="footer-brand">
          <Link href="/" className="footer-logo">
            <Image
              src="/images/vikramaditya-logo.svg"
              alt="Vikramaditya Library"
              width={210}
              height={90}
            />
          </Link>
        </div>

        <div className="footer-column footer-links">
          <h3>Quick Links</h3>

          <nav>
            <Link href="/">Home</Link>
            <span>|</span>
            <Link href="/about">About</Link>
            <span>|</span>
            <Link href="/facilities">Facilities</Link>

            <br />

            <Link href="/membership">Membership</Link>
            <span>|</span>
            <Link href="/gallery">Gallery</Link>
            <span>|</span>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>

        <div className="footer-column footer-social">
          <h3>Follow Us</h3>

          <div className="footer-social-icons">
            <a href="#" aria-label="Instagram">
              <FaInstagram />
            </a>

            <a href="#" aria-label="YouTube">
              <FaYoutube />
            </a>

            <a href="#" aria-label="WhatsApp">
              <FaWhatsapp />
            </a>

            <a href="#" aria-label="Telegram">
              <FaTelegramPlane />
            </a>
          </div>
        </div>

        <div className="footer-column footer-location">
          <div className="footer-info-item">
            <MapPin />

            <div>
              <p>Bhawarkua, Indore (M.P.)</p>
            </div>
          </div>

          <div className="footer-info-item">
            <Clock />

            <div>
              <p>Open 24x7</p>
            </div>
          </div>
        </div>

        <div className="footer-palace">
          <Image
            src="/images/footer-palace-transparent.png"
            alt="Indore heritage palace illustration"
            fill
            sizes="(max-width: 768px) 100vw, 250px"
          />
        </div>

      </div>

      <div className="footer-bottom">
        <p>
          © 2025 Vikramaditya Library. All rights reserved.
        </p>

        <span className="footer-bottom-divider">|</span>

        <p>
          Study Better. Grow Better. <span>♥</span>
        </p>
      </div>

    </footer>
  );
}