export default function PrivacyPolicyPage() {
  return (
    <section className="legal-page">
      <article className="legal-card">
        <h1>Privacy Policy</h1>
        <p className="legal-updated">Last updated: December 2026 — Apna Abhyas Indore</p>

        <h2>1. Information We Collect</h2>
        <p>When you register using OTP or book a study seat, we collect your name, mobile/WhatsApp number, email address, selected plan/shift, and optional KYC verification details (ID type, last digits, address, emergency contact) solely for library membership management and safety compliance.</p>

        <h2>2. How We Use Your Data</h2>
        <ul>
          <li>To allocate and manage your reserved study seat and shift.</li>
          <li>To send OTP codes, booking confirmations, receipts, and renewal reminders via WhatsApp/email.</li>
          <li>To process payments securely via Razorpay (we never store your card/UPI PIN details).</li>
        </ul>

        <h2>3. Data Privacy &amp; Security</h2>
        <p>Your personal details (name, phone, email) are never exposed publicly on our seat availability map or website. Access is restricted strictly to authorized library administration.</p>

        <h2>4. Contact</h2>
        <p>For any privacy questions or data deletion requests, contact us via the Contact page or at our Bhawarkua, Indore reception.</p>
      </article>
    </section>
  );
}
