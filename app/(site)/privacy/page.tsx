export default function PrivacyPolicyPage() {
  return (
    <main style={{ background: "#faf6ef", minHeight: "70vh", padding: "56px 20px" }}>
      <article style={{ maxWidth: 820, margin: "0 auto", background: "#fff", border: "1px solid #eadfcd", borderRadius: 16, padding: "40px 32px", color: "#2b1d16", lineHeight: 1.75 }}>
        <h1 style={{ margin: "0 0 8px", color: "#5a0b0d", fontSize: "2rem" }}>Privacy Policy</h1>
        <p style={{ color: "#7c6252", marginBottom: 24 }}>Last updated: December 2026 — Apna Abhyas Indore</p>

        <h2 style={{ color: "#5a0b0d", fontSize: "1.15rem" }}>1. Information We Collect</h2>
        <p>When you register using OTP or book a study seat, we collect your name, mobile/WhatsApp number, email address, selected plan/shift, and optional KYC verification details (ID type, last digits, address, emergency contact) solely for library membership management and safety compliance.</p>

        <h2 style={{ color: "#5a0b0d", fontSize: "1.15rem" }}>2. How We Use Your Data</h2>
        <ul>
          <li>To allocate and manage your reserved study seat and shift.</li>
          <li>To send OTP codes, booking confirmations, receipts, and renewal reminders via WhatsApp/email.</li>
          <li>To process payments securely via Razorpay (we never store your card/UPI PIN details).</li>
        </ul>

        <h2 style={{ color: "#5a0b0d", fontSize: "1.15rem" }}>3. Data Privacy & Security</h2>
        <p>Your personal details (name, phone, email) are never exposed publicly on our seat availability map or website. Access is restricted strictly to authorized library administration.</p>

        <h2 style={{ color: "#5a0b0d", fontSize: "1.15rem" }}>4. Contact</h2>
        <p>For any privacy questions or data deletion requests, contact us via the Contact page or at our Bhawarkua, Indore reception.</p>
      </article>
    </main>
  );
}
