"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { FaTimes } from "react-icons/fa";

export interface SelectedCustomer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

const PAGE_LIMIT = 15;

export default function CustomerEmailSelect({
  value,
  onChange,
  onSelectCustomer,
  error,
}: {
  value: string;
  onChange: (email: string) => void;
  onSelectCustomer?: (customer: SelectedCustomer | null) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SelectedCustomer[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [fetchErr, setFetchErr] = useState("");

  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const reqIdRef = useRef(0);

  const fetchCustomers = useCallback(async (targetPage: number, q: string, append: boolean) => {
    const reqId = ++reqIdRef.current;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setFetchErr("");

    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        count: String(PAGE_LIMIT),
      });
      if (q.trim()) params.set("search", q.trim());

      const res = await fetch(`/api/customers?${params.toString()}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (reqId !== reqIdRef.current) return;

      if (!res.ok) {
        setFetchErr(json?.message || "Failed to load users");
        return;
      }

      const fetched: SelectedCustomer[] = (json?.data?.data || []).map(
        (c: { _id: string; name?: string; email?: string; phone?: string }) => ({
          _id: String(c._id),
          name: String(c.name || "").trim(),
          email: String(c.email || "").trim().toLowerCase(),
          phone: c.phone ? String(c.phone).trim() : "",
        })
      );

      setItems((prev) => (append ? [...prev, ...fetched] : fetched));
      setPage(targetPage);
      const totalDocs = Number(json?.data?.totalData ?? json?.data?.totalDocs ?? 0);
      const totalPages = Number(json?.data?.totalPages ?? 1);
      setTotal(totalDocs);
      setHasMore(targetPage < totalPages);
    } catch {
      if (reqId !== reqIdRef.current) return;
      setFetchErr("Network error while loading users");
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      fetchCustomers(1, value, false);
    }, value.trim() ? 250 : 0);
    return () => window.clearTimeout(t);
  }, [open, value, fetchCustomers]);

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
      fetchCustomers(page + 1, value, true);
    }
  };

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <div style={{ position: "relative" }}>
        <input
          type="email"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          className={`stg-input ${error ? "is-error" : ""}`}
          placeholder="Select user email or type custom..."
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onSelectCustomer?.(null);
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          style={{ paddingRight: value ? 30 : undefined }}
        />
        {value && (
          <button
            type="button"
            aria-label="Clear email"
            title="Clear email"
            onClick={() => {
              onChange("");
              onSelectCustomer?.(null);
              setOpen(true);
            }}
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              border: "none",
              background: "transparent",
              padding: 4,
              cursor: "pointer",
              color: "#7c6252",
              display: "inline-flex",
            }}
          >
            <FaTimes size={11} />
          </button>
        )}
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
          <div
            id={listboxId}
            ref={listRef}
            role="listbox"
            onScroll={handleScroll}
            style={{ maxHeight: 220, overflowY: "auto" }}
          >
            {loading ? (
              <div style={{ padding: "12px", textAlign: "center", fontSize: "0.82rem", color: "#7c6252" }}>
                Loading users...
              </div>
            ) : fetchErr ? (
              <div style={{ padding: "12px", textAlign: "center", fontSize: "0.82rem", color: "#b91c1c" }}>
                {fetchErr}
              </div>
            ) : items.length === 0 ? (
              <div style={{ padding: "10px 12px", fontSize: "0.8rem", color: "#7c6252" }}>
                {value.trim() ? (
                  <span>
                    No registered user found — <strong>&ldquo;{value.trim()}&rdquo;</strong> will be saved as custom email.
                  </span>
                ) : (
                  "No registered users found."
                )}
              </div>
            ) : (
              <>
                {items.map((u) => {
                  const selected = value.trim().toLowerCase() === u.email.toLowerCase();
                  return (
                    <button
                      key={u._id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onChange(u.email);
                        onSelectCustomer?.(u);
                        setOpen(false);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: 2,
                        padding: "8px 12px",
                        border: "none",
                        borderBottom: "1px solid #f4eee4",
                        background: selected ? "#f7efe1" : "#ffffff",
                        cursor: "pointer",
                        textAlign: "left",
                        fontSize: "0.82rem",
                      }}
                    >
                      <strong style={{ color: selected ? "#5a0b0d" : "#2b1d16" }}>
                        {u.email}
                      </strong>
                      <span style={{ color: "#7c6252", fontSize: "0.75rem" }}>
                        {u.name}
                        {u.phone ? ` · ${u.phone}` : ""}
                      </span>
                    </button>
                  );
                })}

                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => fetchCustomers(page + 1, value, true)}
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
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
