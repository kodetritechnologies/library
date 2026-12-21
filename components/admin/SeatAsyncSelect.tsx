"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { FaChevronDown, FaSearch, FaTimes } from "react-icons/fa";

interface SeatOption {
  _id: string;
  seatNumber: string;
  room: string;
  type: string;
  isActive: boolean;
}

const PAGE_LIMIT = 15;

export default function SeatAsyncSelect({
  value,
  onChange,
  placeholder = "Select seat...",
}: {
  value: string;
  onChange: (seatNumber: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<SeatOption[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const fetchSeats = useCallback(async (targetPage: number, q: string, append: boolean) => {
    const reqId = ++requestIdRef.current;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(PAGE_LIMIT),
        activeOnly: "true",
      });
      if (q.trim()) params.set("search", q.trim());

      const res = await fetch(`/api/seats?${params.toString()}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (reqId !== requestIdRef.current) return;

      if (!res.ok) {
        setError(json?.message || "Failed to load seats");
        return;
      }

      const fetched: SeatOption[] = json?.data?.seats || [];
      setItems((prev) => (append ? [...prev, ...fetched] : fetched));
      setPage(targetPage);
      setTotal(Number(json?.data?.total || 0));
      setHasMore(Boolean(json?.data?.hasMore));
    } catch {
      if (reqId !== requestIdRef.current) return;
      setError("Network error while loading seats");
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  // Lazy load when dropdown opens or search changes (debounced)
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      fetchSeats(1, search, false);
    }, search ? 250 : 0);
    return () => window.clearTimeout(t);
  }, [open, search, fetchSeats]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el || loading || loadingMore || !hasMore) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 28) {
      fetchSeats(page + 1, search, true);
    }
  };

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <div
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        tabIndex={0}
        className="stg-input"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        <span style={{ color: value ? "#2b1d16" : "#8c7a6b", fontWeight: value ? 600 : 400 }}>
          {value || placeholder}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#7c6252" }}>
          {value && (
            <button
              type="button"
              aria-label="Clear seat"
              title="Clear seat"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              style={{
                border: "none",
                background: "transparent",
                padding: 2,
                cursor: "pointer",
                color: "#7c6252",
                display: "inline-flex",
              }}
            >
              <FaTimes size={11} />
            </button>
          )}
          <FaChevronDown
            size={11}
            style={{
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform 0.15s ease",
            }}
          />
        </span>
      </div>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 60,
            background: "#ffffff",
            border: "1px solid #d9cbb8",
            borderRadius: 9,
            boxShadow: "0 12px 28px rgba(43, 29, 22, 0.12)",
            overflow: "hidden",
          }}
        >
          {/* Search Input */}
          <div
            style={{
              position: "relative",
              padding: 8,
              borderBottom: "1px solid #efe6d8",
              background: "#faf7f2",
            }}
          >
            <FaSearch
              size={11}
              style={{
                position: "absolute",
                left: 18,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#8c7a6b",
                pointerEvents: "none",
              }}
            />
            <input
              type="text"
              autoFocus
              className="stg-input"
              placeholder="Search seat or room..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: "6px 10px 6px 28px",
                fontSize: "0.82rem",
                background: "#ffffff",
              }}
            />
          </div>

          {/* Scrollable Lazy List */}
          <div
            id={listboxId}
            ref={listRef}
            role="listbox"
            onScroll={handleScroll}
            style={{
              maxHeight: 220,
              overflowY: "auto",
            }}
          >
            {loading ? (
              <div style={{ padding: "14px 12px", textAlign: "center", fontSize: "0.82rem", color: "#7c6252" }}>
                Loading seats...
              </div>
            ) : error ? (
              <div style={{ padding: "14px 12px", textAlign: "center", fontSize: "0.82rem", color: "#b91c1c" }}>
                {error}
              </div>
            ) : items.length === 0 ? (
              <div style={{ padding: "14px 12px", textAlign: "center", fontSize: "0.82rem", color: "#8c7a6b" }}>
                No matching seats found.
              </div>
            ) : (
              <>
                {items.map((seat) => {
                  const selected = value.toUpperCase() === seat.seatNumber.toUpperCase();
                  return (
                    <button
                      key={seat._id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(seat.seatNumber);
                        setOpen(false);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "8px 12px",
                        border: "none",
                        borderBottom: "1px solid #f4eee4",
                        background: selected ? "#f7efe1" : "#ffffff",
                        cursor: "pointer",
                        textAlign: "left",
                        fontSize: "0.83rem",
                      }}
                    >
                      <span>
                        <strong style={{ color: selected ? "#5a0b0d" : "#2b1d16" }}>
                          {seat.seatNumber}
                        </strong>
                        <span style={{ color: "#7c6252", marginLeft: 6, fontSize: "0.78rem" }}>
                          {seat.room}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: seat.type === "Premium" ? "#f4e6c7" : "#f1ebe2",
                          color: seat.type === "Premium" ? "#6b4f1d" : "#5c4a3d",
                        }}
                      >
                        {seat.type}
                      </span>
                    </button>
                  );
                })}

                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => fetchSeats(page + 1, search, true)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "none",
                      background: "#faf7f2",
                      color: "#5a0b0d",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      cursor: loadingMore ? "default" : "pointer",
                    }}
                  >
                    {loadingMore
                      ? "Loading more..."
                      : `Load more (${items.length} of ${total})`}
                  </button>
                )}

                {!hasMore && total > 0 && (
                  <div
                    style={{
                      padding: "6px 12px",
                      textAlign: "center",
                      fontSize: "0.72rem",
                      color: "#8c7a6b",
                      background: "#fcfaf6",
                    }}
                  >
                    Showing {items.length} of {total} seats
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
