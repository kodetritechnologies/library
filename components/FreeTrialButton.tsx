"use client";

import { useState } from "react";

export default function FreeTrialButton() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const bookTrial = async () => {
    setLoading(true);
    setMsg("");
    setIsError(false);
    try {
      const res = await fetch("/api/bookings/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) setIsError(true);
      setMsg(data.message || (res.ok ? "Trial booked!" : "Could not book trial"));
    } catch {
      setIsError(true);
      setMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <button type="button" className="btn sm ghost" onClick={bookTrial} disabled={loading}>
        {loading ? "Booking..." : "Book 1-Day Free Trial"}
      </button>
      {msg && (
        <span style={{ fontSize: "0.82rem", color: isError ? "#b91c1c" : "#166534" }}>
          {msg}
        </span>
      )}
    </div>
  );
}
