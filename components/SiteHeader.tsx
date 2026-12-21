"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AuthModal, { type AuthUser } from "./AuthModal";
import ProfileDropdown from "./ProfileDropdown";
import { UserRound } from "lucide-react";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Facilities", href: "/facilities" },
  { name: "Membership", href: "/membership" },
  { name: "Seats", href: "/seats" },
  { name: "Gallery", href: "/gallery" },
  { name: "Reviews", href: "/reviews" },
  { name: "Contact", href: "/contact" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("917311234567");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => {
        const wa = String(j?.data?.whatsapp || "").replace(/\D/g, "");
        if (wa) setWhatsappNumber(wa);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.user) {
          setUser(data.user);
        } else if (
          active &&
          typeof window !== "undefined" &&
          new URLSearchParams(window.location.search).get("auth") === "login"
        ) {
          setAuthModalOpen(true);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "customer" }),
    }).catch(() => {});
    setUser(null);
  };

  return (
    <>
      <header className={`site-header ${isHome ? "" : "site-header--maroon"}`}>
        <div className="header-container">
          <Link href="/" className="header-logo">
            <Image
              src="/images/Apna Abhyas Indore EdTech Logo.png"
              alt="Apna Abhyas Indore"
              width={185}
              height={56}
              style={{ objectFit: "contain" }}
              priority
            />
          </Link>

          <nav className="header-nav">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={pathname === link.href ? "active" : ""}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            {!user ? (
              <button
                type="button"
                className="auth-header-button"
                onClick={() => setAuthModalOpen(true)}
              >
                <UserRound size={18} />
                <span>Sign In / Sign Up</span>
              </button>
            ) : (
              <ProfileDropdown
                userName={user.name}
                userEmail={user.email}
                avatar={(user as AuthUser & { avatar?: string }).avatar}
                onLogout={handleLogout}
              />
            )}

            {isHome ? (
              <a
                href={`https://wa.me/${whatsappNumber}?text=Hi%2C%20I%20would%20like%20to%20enquire%20about%20seat%20availability%20at%20Apna%20Abhyas%20Indore.`}
                target="_blank"
                rel="noreferrer"
                className="enquire-button"
              >
                <Image
                  src="/images/whatsapp.png"
                  alt="WhatsApp"
                  width={20}
                  height={20}
                />
                Enquire Now
                <span>→</span>
              </a>
            ) : (
              <Link
                href="/contact"
                className="enquire-button enquire-button--gold"
              >
                Contact Us
                <span>→</span>
              </Link>
            )}
          </div>
        </div>

        {!isHome && (
          <div className="header-palace" aria-hidden="true">
            <Image
              src="/images/footer-palace-transparent.png"
              alt=""
              fill
              sizes="240px"
            />
          </div>
        )}
      </header>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLogin={(loggedInUser) => {
          setUser(loggedInUser);
          setAuthModalOpen(false);
        }}
      />
    </>
  );
}
