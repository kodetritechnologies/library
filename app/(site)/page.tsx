import AboutSection from "@/components/AboutSection";
import HeroSection from "@/components/HeroSection";
import MembershipSection from "@/components/MembershipSection";
import StatsSection from "@/components/StatsSection";
import TestimonialsCTASection from "@/components/TestimonialsCTASection";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <HeroSection />
      <StatsSection />
      <AboutSection />
      <MembershipSection />
      <TestimonialsCTASection />
    </>
  )
}