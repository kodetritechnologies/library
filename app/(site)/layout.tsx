import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { Kalam } from "next/font/google";

const kalam = Kalam({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-kalam",
});


export default async function SiteLayout({ children }: { children: ReactNode }) {

  return (
    <body className={kalam.variable}>
      <SiteHeader />
      <main className="page">
        {children}
      </main>
      <SiteFooter />
    </body>
  );
}
