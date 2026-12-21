"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { FaArrowRight, FaSearch, FaTimes } from "react-icons/fa";
import type { ShellNavItem } from "../Shell";

export interface SearchEntry {
  href: string;
  label: string;
  group: string;
}

interface AdminSearchPaletteProps {
  nav: ShellNavItem[];
  renderIcon: (href: string) => React.ReactNode;
  triggerLabel?: string;
  placeholder?: string;
}

export default function AdminSearchPalette({
  nav,
  renderIcon,
  triggerLabel = "Search modules...",
  placeholder = "Search any module, setting, or action...",
}: AdminSearchPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const entries = useMemo<SearchEntry[]>(() => {
    const list: SearchEntry[] = [];
    for (const item of nav) {
      if (item.children?.length) {
        for (const child of item.children) {
          list.push({
            href: child.href,
            label: child.label,
            group: item.label,
          });
        }
      } else {
        list.push({
          href: item.href,
          label: item.label,
          group: "Modules",
        });
      }
    }

    // Convenient deep action for Gallery
    if (list.some((e) => e.href === "/admin/gallery")) {
      list.push({
        href: "/admin/gallery/upload",
        label: "Upload Gallery Photos",
        group: "Quick Actions",
      });
    }

    return list;
  }, [nav]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.label.toLowerCase().includes(q) ||
        e.group.toLowerCase().includes(q) ||
        e.href.toLowerCase().includes(q)
    );
  }, [entries, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  };

  const navigate = (href: string) => {
    close();
    router.push(href);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        tag === "button" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }

      if (e.key === " " && !open && !isTyping) {
        e.preventDefault();
        setOpen(true);
        return;
      }

      if (!open) return;

      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        navigate(filtered[activeIndex].href);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, filtered, activeIndex]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="adm-search-trigger"
        onClick={() => setOpen(true)}
        aria-label="Search navigation"
        title="Search (Space or Ctrl+K)"
      >
        <FaSearch size={12} />
        <span className="adm-search-trigger-text">{triggerLabel}</span>
        <kbd className="adm-search-kbd">Space</kbd>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="adm-search-overlay"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label="Search navigation"
          >
            <div
              className="adm-search-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-search-input-row">
                <FaSearch size={15} className="adm-search-input-icon" />
                <input
                  ref={inputRef}
                  type="text"
                  className="adm-search-input"
                  placeholder={placeholder}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                />
                <button
                  type="button"
                  className="adm-search-close"
                  onClick={close}
                  aria-label="Close search"
                >
                  <FaTimes size={13} />
                </button>
              </div>

              <div className="adm-search-list">
                {filtered.length === 0 ? (
                  <p className="adm-search-empty">
                    No module found for &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  filtered.map((item, idx) => (
                    <button
                      key={item.href}
                      type="button"
                      className={`adm-search-item ${idx === activeIndex ? "active" : ""}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigate(item.href)}
                    >
                      <span className="adm-search-item-icon">
                        {renderIcon(item.href)}
                      </span>
                      <span className="adm-search-item-meta">
                        <strong>{item.label}</strong>
                        <small>{item.group}</small>
                      </span>
                      <FaArrowRight size={11} className="adm-search-item-arrow" />
                    </button>
                  ))
                )}
              </div>

              <div className="adm-search-foot">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
