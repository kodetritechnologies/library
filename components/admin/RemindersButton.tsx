"use client";

import { useState } from "react";
import { FaBell } from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

export default function RemindersButton({
  className = "btn sm ghost",
  label = "Send Reminders",
}: {
  className?: string;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cron/reminders", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notifySuccess(data.message || "Reminders sent successfully!");
      } else {
        notifyError(data.message || "Failed to send reminders.");
      }
    } catch {
      notifyError("Network error while sending reminders.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      className={className}
      onClick={handleRun}
      disabled={loading}
      title="Send Due / Expiry Reminders"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        padding: "8px 13px",
        borderRadius: 8,
        background: "#fff8eb",
        border: "1px solid #ecd49f",
        color: "#8a5a10",
        fontSize: "0.82rem",
        fontWeight: 600,
        cursor: loading ? "default" : "pointer",
        whiteSpace: "nowrap",
      }}
    >
      <FaBell size={12} />
      {loading ? "Sending..." : label}
    </button>
  );
}
