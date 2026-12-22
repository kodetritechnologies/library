import Image from "next/image";
import Link from "next/link";
import { MapPin, Clock } from "lucide-react";
import {
  FaInstagram,
  FaYoutube,
  FaWhatsapp,
  FaTelegramPlane,
  FaHeart,
} from "react-icons/fa";
import dbConnect from "@/lib/db/dbConnect";
import Setting from "@/lib/db/models/Setting";

function parseItems(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) out[row.slice(0, idx)] = row.slice(idx + 1);
  }
  return out;
}

export default async function SiteFooter() {
  let info: Record<string, string> = {};
  try {
    await dbConnect();
    const doc = await Setting.findOne({ slug: "library_info" }).lean();
    info = parseItems(doc?.items || []);
  } catch {}

  const libraryName = info.libraryName || "Apna Abhyas Indore";
  const address = info.address || "Bhawarkua, Indore (M.P.)";
  const timings = info.timings || "Open 24x7";
  const whatsapp = (info.whatsapp || "917311234567").replace(/\D/g, "");
  const instagram = info.instagram || "https://instagram.com";
  const youtube = info.youtube || "https://youtube.com";
  const telegram = info.telegram || "https://t.me";

  return (
    <footer className="site-footer">
      <div className="footer-top-accent" aria-hidden="true" />

      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/" className="footer-logo" aria-label={libraryName}>
              <Image
                src="/images/Apna Abhyas Indore EdTech Logo.webp"
                alt={libraryName}
                width={200}
                height={64}
                style={{ objectFit: "contain" }}
              />
            </Link>
            <p className="footer-tagline">
              Calm, focused self-study environment built for serious aspirants in Indore.
            </p>
          </div>

          <div className="footer-column footer-links">
            <h3>Quick Links</h3>
            <nav aria-label="Footer navigation">
              <Link href="/">Home</Link>
              <Link href="/membership">Membership</Link>
              <Link href="/about">About</Link>
              <Link href="/gallery">Gallery</Link>
              <Link href="/facilities">Facilities</Link>
              <Link href="/reviews">Reviews</Link>
              <Link href="/seats">Seats</Link>
              <Link href="/contact">Contact</Link>
            </nav>
          </div>

          <div className="footer-column footer-location">
            <h3>Visit Us</h3>
            <div className="footer-info-list">
              <div className="footer-info-item">
                <MapPin aria-hidden="true" />
                <p>{address}</p>
              </div>
              <div className="footer-info-item">
                <Clock aria-hidden="true" />
                <p>{timings}</p>
              </div>
            </div>
          </div>

          <div className="footer-column footer-social">
            <h3>Follow Us</h3>
            <div className="footer-social-icons">
              <a
                href={instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="social-instagram"
              >
                <FaInstagram />
              </a>

              <a
                href={youtube}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="social-youtube"
              >
                <FaYoutube />
              </a>

              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="social-whatsapp"
              >
                <FaWhatsapp />
              </a>

              <a
                href={telegram}
                target="_blank"
                rel="noreferrer"
                aria-label="Telegram"
                className="social-telegram"
              >
                <FaTelegramPlane />
              </a>
            </div>
          </div>
        </div>

        <div className="footer-palace" aria-hidden="true">
          <Image
            src="/images/footer-rajwada-premium.svg"
            alt=""
            width={420}
            height={200}
            priority={false}
          />
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <p className="footer-copy">
            © {new Date().getFullYear()} {libraryName}. All rights reserved.
          </p>

          <p className="footer-legal">
            <Link href="/privacy">Privacy</Link>
            <span className="footer-bottom-divider">•</span>
            <Link href="/terms">Terms</Link>
            <span className="footer-bottom-divider">•</span>
            <Link href="/refund-policy">Refund Policy</Link>
          </p>

          <p className="footer-motto">
            Study Better. Grow Better.{" "}
            <span className="footer-heart" aria-hidden="true">
              <FaHeart />
            </span>
          </p>

          <p className="footer-credit">
            Designed by{" "}
            <a
              href="https://kodetri.com/"
              target="_blank"
              rel="noreferrer"
            >
              Kodetri Technologies
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
