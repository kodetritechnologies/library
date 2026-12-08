"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import AuthModal from "./AuthModal";
import ProfileDropdown from "./ProfileDropdown";
import { UserRound } from "lucide-react";


const navLinks = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Facilities", href: "/facilities" },
  { name: "Membership", href: "/membership" },
  { name: "Gallery", href: "/gallery" },
  { name: "Reviews", href: "/reviews" },
  { name: "Contact", href: "/contact" },
];

export default function SiteHeader() {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="header-container">

          <Link href="/" className="header-logo">
            <Image
              src="/images/vikramaditya-logo.svg"
              alt="Vikramaditya Library"
              width={280}
              height={85}
              priority
            />
          </Link>

          <nav className="header-nav">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={link.href === "/" ? "active" : ""}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="header-actions">

            {!isLoggedIn ? (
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
                userName="Library Member"
                userEmail="member@example.com"
                onLogout={() => setIsLoggedIn(false)}
              />
            )}

            <Link href="/contact" className="enquire-button">
              <Image
                src="/images/whatsapp.png"
                alt="WhatsApp"
                width={20}
                height={20}
              />
              Enquire Now
              <span>→</span>
            </Link>

          </div>
        </div>
      </header>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLogin={() => {
          setIsLoggedIn(true);
          setAuthModalOpen(false);
        }}
      />
    </>
  );
}