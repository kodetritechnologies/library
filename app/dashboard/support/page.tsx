"use client";

import { useCallback, useEffect, useState } from "react";
import { FaPlus } from "react-icons/fa";
import { Badge, Card, Table } from "@/components/ui";
import AdminModal from "@/components/admin/AdminModal";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

interface TicketRow {
  _id: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function DashboardSupportPage() {
  const [rows, setRows] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    try {
      const res = await fetch("/api/contact?count=20", { cache: "no-store" });
      const json = await res.json();
      setRows(json?.data?.data || []);
    } catch {
      notifyError("Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/contact?count=20", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (active) setRows(json?.data?.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      notifyError("Please enter both subject and message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
          source: "support",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubject("");
        setMessage("");
        setShowModal(false);
        notifySuccess(data.message || "Support ticket submitted!");
        loadTickets();
      } else {
        notifyError(data.message || "Failed to submit ticket.");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          className="btn sm"
          onClick={() => setShowModal(true)}
          style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
        >
          <FaPlus size={11} /> New Ticket
        </button>
      </div>

      <AdminModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="New Ticket"
        maxWidth={540}
      >
        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gap: 14 }}>
            <div className="stg-field">
              <label className="stg-label">Subject *</label>
              <input
                className="stg-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Seat change request"
                required
              />
            </div>

            <div className="stg-field">
              <label className="stg-label">Message *</label>
              <textarea
                className="d-textarea"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your issue or question"
                required
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 18,
              paddingTop: 14,
              borderTop: "1px solid #efe4d7",
            }}
          >
            <button
              type="button"
              className="btn sm ghost"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn sm" disabled={submitting}>
              {submitting ? "Sending..." : "Send Request"}
            </button>
          </div>
        </form>
      </AdminModal>

      <Card title={`My Requests (${rows.length})`}>
        {loading ? (
          <p className="d-empty">Loading requests...</p>
        ) : (
          <Table
            rows={rows}
            empty="No requests yet."
            cols={[
              { h: "Subject", r: (x) => <strong>{x.subject}</strong> },
              {
                h: "Message",
                r: (x) => (
                  <span style={{ color: "#5a4436", fontSize: "0.88rem" }}>
                    {x.message}
                  </span>
                ),
              },
              { h: "Status", r: (x) => <Badge text={x.status} /> },
              {
                h: "Date",
                r: (x) => (
                  <span style={{ whiteSpace: "nowrap", fontSize: "0.84rem", color: "#6b5344" }}>
                    {new Date(x.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                ),
              },
            ]}
          />
        )}
      </Card>
    </>
  );
}
