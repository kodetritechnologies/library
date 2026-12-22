import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Kalam } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const kalam = Kalam({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-kalam",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://apnaabhyasindore.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Apna Abhyas Indore — 24x7 Peaceful Study Library in Bhawarkua",
    template: "%s | Apna Abhyas Indore",
  },
  description:
    "Apna Abhyas Indore offers a peaceful, AC, 24x7 self-study library and reading room in Bhawarkua, Indore with high-speed Wi-Fi, comfortable seating, and flexible shift plans.",
  keywords: [
    "Apna Abhyas Indore",
    "study library in Bhawarkua Indore",
    "24x7 reading room Indore",
    "self study library Indore",
    "competitive exam library Indore",
    "MPPSC UPSC study hall Indore",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "Apna Abhyas Indore",
    title: "Apna Abhyas Indore — 24x7 Study Library & Reading Room",
    description:
      "Peaceful, air-conditioned, 24x7 study hall in Bhawarkua, Indore with high-speed Wi-Fi, reserved seats, and flexible monthly plans.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Apna Abhyas Indore — 24x7 Study Library",
    description:
      "Peaceful AC reading room and study hall in Bhawarkua, Indore.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Library",
  name: "Apna Abhyas Indore",
  description:
    "24x7 air-conditioned self-study library and reading room in Bhawarkua, Indore.",
  url: siteUrl,
  telephone: "+91-731-123-4567",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Bhawarkua",
    addressLocality: "Indore",
    addressRegion: "Madhya Pradesh",
    addressCountry: "IN",
  },
  openingHours: "Mo-Su 00:00-23:59",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${kalam.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: "12px",
              background: "#fffaf2",
              color: "#3d2219",
              border: "1px solid #e4d6c7",
              boxShadow: "0 10px 28px rgba(61, 6, 8, 0.14)",
              fontSize: "0.9rem",
              fontWeight: 500,
            },
            success: {
              iconTheme: { primary: "#15803d", secondary: "#ffffff" },
              style: {
                border: "1px solid #a7f3d0",
                background: "#f0fdf4",
                color: "#065f46",
              },
            },
            error: {
              iconTheme: { primary: "#b91c1c", secondary: "#ffffff" },
              style: {
                border: "1px solid #fecaca",
                background: "#fef2f2",
                color: "#991b1b",
              },
            },
          }}
        />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
