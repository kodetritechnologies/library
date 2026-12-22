import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import NoticePopupModal from "@/components/NoticePopupModal";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <SiteHeader />
      <main className="page">
        {children}
      </main>
      <SiteFooter />
      <NoticePopupModal />
    </div>
  );
}
