"use client";

import { useEffect, useState } from "react";
import { FaBullhorn, FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";

interface NoticeItem {
  _id: string;
  title: string;
  message: string;
  priority?: "normal" | "important";
  createdAt?: string;
}

const STORAGE_KEY = "aa_seen_notice_id";

export default function NoticePopupModal() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/notices?page=1&count=5", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        const list: NoticeItem[] = json?.data?.data || [];
        if (!list.length) return;

        // Sort important notices first, preserving newest order inside each group
        const sorted = [...list].sort((a, b) => {
          const ap = a.priority === "important" ? 1 : 0;
          const bp = b.priority === "important" ? 1 : 0;
          return bp - ap;
        });

        const latestId = sorted[0]?._id;
        try {
          if (latestId && window.sessionStorage.getItem(STORAGE_KEY) === latestId) {
            return;
          }
        } catch {}

        setNotices(sorted);
        setIndex(0);
        setOpen(true);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleClose = () => {
    setOpen(false);
    const latestId = notices[0]?._id;
    if (latestId) {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, latestId);
      } catch {}
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, notices]);

  if (!open || notices.length === 0) return null;
  const current = notices[index] || notices[0];
  const isImportant = current.priority === "important";

  return (
    <div
      className="notice-modal-overlay"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Library notice"
    >
      <div className="notice-modal" onClick={(e) => e.stopPropagation()}>
        <div className={`notice-modal-head ${isImportant ? "is-important" : ""}`}>
          <div className="notice-modal-brand">
            <span className="notice-modal-icon">
              <FaBullhorn size={18} />
            </span>
            <div>
              <span className="notice-modal-kicker">
                {isImportant ? "Important Notice" : "Library Notice Board"}
              </span>
              <h3>{current.title}</h3>
            </div>
          </div>

          <button
            type="button"
            className="notice-modal-close"
            aria-label="Close notice"
            onClick={handleClose}
          >
            <FaTimes size={14} />
          </button>
        </div>

        <div className="notice-modal-body">
          <p>{current.message}</p>
        </div>

        <div className="notice-modal-foot">
          {notices.length > 1 ? (
            <div className="notice-modal-nav">
              <button
                type="button"
                aria-label="Previous notice"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                <FaChevronLeft size={11} />
              </button>
              <span>
                {index + 1} / {notices.length}
              </span>
              <button
                type="button"
                aria-label="Next notice"
                disabled={index === notices.length - 1}
                onClick={() => setIndex((i) => Math.min(notices.length - 1, i + 1))}
              >
                <FaChevronRight size={11} />
              </button>
            </div>
          ) : (
            <span className="notice-modal-sub">Apna Abhyas Indore</span>
          )}

          <button
            type="button"
            className="notice-modal-ok"
            onClick={handleClose}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
