"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import AdminSearchPalette from "./admin/AdminSearchPalette";
import { useAuth } from "./AuthProvider";
import {
  FaBars,
  FaBuilding,
  FaBullhorn,
  FaCalendarCheck,
  FaChair,
  FaChevronDown,
  FaClipboardCheck,
  FaClock,
  FaCog,
  FaCreditCard,
  FaEnvelope,
  FaEnvelopeOpenText,
  FaExternalLinkAlt,
  FaFolderOpen,
  FaImages,
  FaKey,
  FaLifeRing,
  FaMoneyBillWave,
  FaReceipt,
  FaShareAlt,
  FaSignOutAlt,
  FaStar,
  FaTags,
  FaThLarge,
  FaTicketAlt,
  FaTimes,
  FaUserCircle,
  FaUsers,
  FaUserShield,
  FaWhatsapp,
} from "react-icons/fa";

export interface ShellNavItem {
  href: string;
  label: string;
  children?: ShellNavItem[];
}

interface ShellProps {
  kind: "admin" | "customer";
  name: string;
  avatar?: string;
  label: string;
  nav: ShellNavItem[];
  children: ReactNode;
}

function getNavIcon(href: string) {
  if (href === "/admin" || href === "/dashboard") return <FaThLarge size={14} />;
  if (href.includes("/seats")) return <FaChair size={14} />;
  if (href.includes("/bookings")) return <FaCalendarCheck size={14} />;
  if (href.includes("/attendance")) return <FaClipboardCheck size={14} />;
  if (href.includes("/payments")) return <FaMoneyBillWave size={14} />;
  if (href.includes("/expenses")) return <FaReceipt size={14} />;
  if (href.includes("/lockers")) return <FaKey size={13} />;
  if (href.includes("/shifts")) return <FaClock size={14} />;
  if (href.includes("/notices")) return <FaBullhorn size={13} />;
  if (href.includes("/coupons")) return <FaTicketAlt size={14} />;
  if (href.includes("/enquiries")) return <FaEnvelopeOpenText size={14} />;
  if (href.includes("/plans")) return <FaTags size={14} />;
  if (href.includes("/facilities")) return <FaBuilding size={14} />;
  if (href.includes("/categories")) return <FaFolderOpen size={14} />;
  if (href.includes("/gallery")) return <FaImages size={14} />;
  if (href.includes("/reviews")) return <FaStar size={14} />;
  if (href.includes("/customers")) return <FaUsers size={14} />;
  if (href.includes("/social-links")) return <FaShareAlt size={14} />;
  if (href.includes("/whatsapp-settings")) return <FaWhatsapp size={14} />;
  if (href.includes("/smtp-settings")) return <FaEnvelope size={14} />;
  if (href.includes("/payment-settings")) return <FaCreditCard size={14} />;
  if (href.includes("/staff-settings")) return <FaUserShield size={14} />;
  if (href.includes("/settings")) return <FaCog size={14} />;
  if (href.includes("/profile")) return <FaUserCircle size={14} />;
  if (href.includes("/support")) return <FaLifeRing size={14} />;
  return <FaThLarge size={14} />;
}

export default function Shell({ kind, name, avatar, nav, children }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { setUser } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of nav) {
      if (item.children?.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`))) {
        initial[item.label] = true;
      }
    }
    return initial;
  });

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: kind }),
    });
    if (kind === "customer") {
      setUser(null);
    }
    router.push(kind === "admin" ? "/admin/login" : "/");
    router.refresh();
  };

  return (
    <div className="d-shell">
      <div
        className={`d-overlay ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`d-side ${menuOpen ? "open" : ""}`}>
        <div className="d-side-top">
          <div className="d-brand" style={{ justifyContent: "center", paddingBottom: 16, marginBottom: 10 }}>
            <Link
              href={kind === "admin" ? "/admin" : "/dashboard"}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                background: "#fffaf2",
                borderRadius: 12,
                padding: "8px 12px",
              }}
            >
              <Image
                src="/images/Apna Abhyas Indore EdTech Logo.png"
                alt="Apna Abhyas Indore"
                width={180}
                height={52}
                style={{ objectFit: "contain", width: "100%", height: "auto", maxHeight: 46 }}
                priority
              />
            </Link>
          </div>
        </div>

        <div className="d-side-scroll">
          <nav className="d-nav">
            {nav.map((item) => {
              if (item.children?.length) {
                const hasActiveChild = item.children.some(
                  (c) => pathname === c.href || pathname.startsWith(`${c.href}/`)
                );
                const isOpen = Boolean(openGroups[item.label]);
                return (
                  <div className="d-nav-group" key={item.label}>
                    <button
                      type="button"
                      className={`d-nav-trigger ${hasActiveChild ? "active" : ""}`}
                      onClick={() => toggleGroup(item.label)}
                      aria-expanded={isOpen}
                    >
                      <span className="d-nav-icon">{getNavIcon(item.href)}</span>
                      <span className="d-nav-label">{item.label}</span>
                      <FaChevronDown
                        size={11}
                        className={`d-nav-chevron ${isOpen ? "open" : ""}`}
                      />
                    </button>

                    {isOpen && (
                      <div className="d-nav-sub">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMenuOpen(false)}
                            className={pathname === child.href ? "active" : ""}
                          >
                            <span className="d-nav-icon">{getNavIcon(child.href)}</span>
                            <span>{child.label}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={pathname === item.href ? "active" : ""}
                >
                  <span className="d-nav-icon">{getNavIcon(item.href)}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="d-side-foot">
          <a
            href="https://kodetri.com/"
            target="_blank"
            rel="noreferrer"
            className="d-side-credit"
          >
            <span>Powered by</span>
            <strong>Kodetri Technologies</strong>
          </a>
        </div>
      </aside>

      <div className="d-main-wrap">
        <header className="d-topbar">
          <div className="d-topbar-left">
            <button
              type="button"
              className="d-menu-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
            </button>

            <AdminSearchPalette
              nav={nav}
              renderIcon={getNavIcon}
              triggerLabel={kind === "admin" ? "Search modules..." : "Search pages..."}
              placeholder={
                kind === "admin"
                  ? "Search any module, setting, or action..."
                  : "Search bookings, locker, profile, support..."
              }
            />
          </div>

          <div className="d-topbar-right">
            {kind === "admin" && (
              <>
                <Link
                  href="/admin/enquiries"
                  className="d-icon-btn"
                  title="Enquiries"
                  aria-label="Enquiries"
                >
                  <FaEnvelopeOpenText size={14} />
                </Link>
                <Link
                  href="/admin/seats"
                  className="d-icon-btn"
                  title="Room & Seat Map"
                  aria-label="Room & Seat Map"
                >
                  <FaChair size={14} />
                </Link>
              </>
            )}

            <Link
              href="/"
              target="_blank"
              className="d-website-btn"
              title="Go to Website"
            >
              <span>Go to Website</span>
              <FaExternalLinkAlt size={11} />
            </Link>

            {kind === "customer" && (
              <Link
                href="/dashboard/profile"
                title={name || "Profile"}
                aria-label="Profile"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "2px solid #e4d6c7",
                  background: "#5a0b0d",
                  color: "#fffaf2",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  textDecoration: "none",
                  flexShrink: 0,
                }}
              >
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt={name || "Profile"}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  (name || "U")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || "")
                    .join("") || "U"
                )}
              </Link>
            )}

            <button
              type="button"
              className="d-icon-btn"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
            >
              <FaSignOutAlt size={14} />
            </button>
          </div>
        </header>

        <main className="d-main">{children}</main>
      </div>
    </div>
  );
}
