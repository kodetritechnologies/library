"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FaChevronDown,
  FaChevronRight,
  FaCloudUploadAlt,
  FaEdit,
  FaExclamationCircle,
  FaEye,
  FaEyeSlash,
  FaFolder,
  FaFolderOpen,
  FaImages,
  FaPlus,
  FaReceipt,
  FaSave,
  FaSearch,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import { confirmDelete } from "@/lib/helpers/confirm";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import AdminModal from "./AdminModal";

interface CategoryRow {
  _id: string;
  name: string;
  slug: string;
  type: "gallery" | "expense" | "review";
  description?: string;
  isActive?: boolean;
  itemCount?: number;
  activeItemCount?: number;
  totalAmount?: number;
  cover?: string;
}

export default function CategoryManager({
  initialType = "all",
}: {
  initialType?: "all" | "gallery" | "expense" | "review";
}) {
  const [catFilter, setCatFilter] = useState<"all" | "gallery" | "expense" | "review">(initialType);
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedTypes, setExpandedTypes] = useState<Record<string, boolean>>({
    gallery: true,
    expense: true,
    review: true,
  });

  const toggleGroup = (typeKey: string) => {
    setExpandedTypes((prev) => ({ ...prev, [typeKey]: !prev[typeKey] }));
  };

  const setAllExpanded = (open: boolean) => {
    setExpandedTypes({ gallery: open, expense: open, review: open });
  };

  // Add form state
  const [name, setName] = useState("");
  const [newType, setNewType] = useState<"gallery" | "expense" | "review">(
    initialType === "expense" || initialType === "review" ? initialType : "gallery"
  );
  const [description, setDescription] = useState("");
  const [nameError, setNameError] = useState("");
  const [creating, setCreating] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Edit modal state
  const [editRow, setEditRow] = useState<CategoryRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editErr, setEditErr] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ withCounts: "true" });
      if (catFilter !== "all") params.set("type", catFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/categories?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      setRows(json?.data || []);
    } catch {
      notifyError("Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }, [catFilter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      load().catch(() => {});
    }, 180);
    return () => window.clearTimeout(t);
  }, [load]);

  const validateName = (v: string) => {
    const trimmed = v.trim();
    if (!trimmed) return "Category name is required.";
    if (trimmed.length < 2) return "Name must be at least 2 characters.";
    if (trimmed.length > 60) return "Name cannot exceed 60 characters.";
    return "";
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateName(name);
    setNameError(err);
    if (err) return;

    setCreating(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          type: newType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to create category");
        return;
      }
      setName("");
      setDescription("");
      setNameError("");
      setShowAddModal(false);
      notifySuccess(data.message || "Category created!");
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (row: CategoryRow) => {
    const active = row.isActive !== false;
    try {
      const res = await fetch(`/api/categories/${row._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !active }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Update failed");
        return;
      }
      setRows((prev) =>
        prev.map((r) => (r._id === row._id ? { ...r, isActive: !active } : r))
      );
      notifySuccess(!active ? "Category enabled." : "Category hidden.");
    } catch {
      notifyError("Network error. Please try again.");
    }
  };

  const handleDelete = async (row: CategoryRow) => {
    const ok = await confirmDelete(`"${row.name}" category`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/categories/${row._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Delete failed");
        return;
      }
      setRows((prev) => prev.filter((r) => r._id !== row._id));
      notifySuccess("Category deleted!");
    } catch {
      notifyError("Network error. Please try again.");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow) return;
    const err = validateName(editName);
    setEditErr(err);
    if (err) return;

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/categories/${editRow._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Failed to update category");
        return;
      }
      notifySuccess(data.message || "Category updated!");
      setEditRow(null);
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="stg-page" style={{ maxWidth: 1080 }}>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaFolderOpen />
          </div>
          <div>
            <h2 className="stg-hero-title">Categories</h2>
            <p className="stg-hero-sub">
              Manage all Gallery, Expense &amp; Review categories in one place. All dropdowns and filters update dynamically.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span className="stg-status stg-status--gold">
            <span className="stg-status-dot" />
            {rows.length} Categories
          </span>
          <button
            type="button"
            className="stg-btn-primary"
            style={{ padding: "8px 14px", fontSize: "0.84rem" }}
            onClick={() => {
              setNameError("");
              setShowAddModal(true);
            }}
          >
            <FaPlus size={12} />
            Add Category
          </button>
        </div>
      </div>

      {/* Add Category Modal */}
      <AdminModal
        open={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setNameError("");
        }}
        title="Add New Category"
        subtitle="Synced with Gallery, Expenses & PDF Bill"
        maxWidth={560}
      >
        <form onSubmit={handleCreate} noValidate>
          <div style={{ display: "grid", gap: 14 }}>
            <div className="stg-field">
              <label className="stg-label">Category Name *</label>
              <input
                className={`stg-input ${nameError ? "is-error" : ""}`}
                placeholder={
                  newType === "expense"
                    ? "e.g. Rent, Electricity, Wi-Fi, Maintenance"
                    : newType === "gallery"
                      ? "e.g. Events, Toppers, Cabin Zone"
                      : "e.g. School Student, College Student"
                }
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  setNameError(validateName(v));
                }}
              />
              {nameError && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {nameError}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Category Type *</label>
              <select
                className="stg-select"
                value={newType}
                onChange={(e) =>
                  setNewType(e.target.value as "gallery" | "expense" | "review")
                }
              >
                <option value="gallery">Gallery</option>
                <option value="expense">Expense</option>
                <option value="review">Review (Student Category)</option>
              </select>
            </div>

            <div className="stg-field">
              <label className="stg-label">Description (Optional)</label>
              <input
                className="stg-input"
                placeholder="Short note about this category"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
              onClick={() => {
                setShowAddModal(false);
                setNameError("");
              }}
            >
              Cancel
            </button>
            <button type="submit" className="stg-btn-primary" disabled={creating}>
              <FaPlus size={12} />
              {creating ? "Adding..." : "Add Category"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Categories Tree View */}
      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaFolderOpen />
            Category Tree
            <span className="gal-cat-count">{rows.length}</span>
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="stg-btn-secondary"
              style={{ padding: "6px 10px", fontSize: "0.78rem" }}
              onClick={() => setAllExpanded(true)}
            >
              Expand All
            </button>
            <button
              type="button"
              className="stg-btn-secondary"
              style={{ padding: "6px 10px", fontSize: "0.78rem" }}
              onClick={() => setAllExpanded(false)}
            >
              Collapse All
            </button>
            <div className="gal-search-wrap" style={{ minWidth: 210 }}>
              <FaSearch size={12} className="gal-search-icon" />
              <input
                className="stg-input"
                style={{ padding: "7px 12px 7px 32px", fontSize: "0.84rem" }}
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="stg-card-body">
          {/* Type Filter */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            {(
              [
                { value: "all", label: "All Types" },
                { value: "gallery", label: "Gallery" },
                { value: "expense", label: "Expense" },
                { value: "review", label: "Review" },
              ] as const
            ).map((t) => (
              <button
                key={t.value}
                type="button"
                className={`sr-tab ${catFilter === t.value ? "active" : ""}`}
                onClick={() => {
                  setCatFilter(t.value);
                  if (t.value !== "all") {
                    setExpandedTypes((prev) => ({ ...prev, [t.value]: true }));
                  }
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="d-empty">Loading categories...</p>
          ) : (() => {
            const groups: {
              key: "gallery" | "expense" | "review";
              label: string;
              accent: string;
              softBg: string;
            }[] = [
              { key: "gallery", label: "Gallery Categories", accent: "#6b4f1d", softBg: "#f6efe1" },
              { key: "expense", label: "Expense Categories", accent: "#7a1c1f", softBg: "#fbecec" },
              { key: "review", label: "Review Categories (Student Type)", accent: "#1e40af", softBg: "#eff6ff" },
            ];

            const visibleGroups = groups.filter((g) => {
              if (catFilter !== "all" && catFilter !== g.key) return false;
              const items = rows.filter((r) => r.type === g.key);
              if (search.trim() && items.length === 0) return false;
              return true;
            });

            if (visibleGroups.length === 0) {
              return <p className="d-empty">No matching categories found.</p>;
            }

            return (
              <div
                style={{
                  fontSize: "0.88rem",
                  lineHeight: 1.4,
                  padding: "4px 2px",
                }}
              >
                {/* Virtual Root */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "4px 6px 8px",
                    color: "#5a0b0d",
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    letterSpacing: "0.02em",
                  }}
                >
                  <FaFolderOpen size={14} />
                  <span>All Categories</span>
                  <span style={{ color: "#8c7a6b", fontWeight: 500 }}>({rows.length})</span>
                </div>

                {/* Type Branches */}
                <div style={{ marginLeft: 12, paddingLeft: 14, borderLeft: "1px solid #d9cbb8" }}>
                  {visibleGroups.map((g, gIdx) => {
                    const items = rows.filter((r) => r.type === g.key);
                    const isOpen = search.trim() ? true : expandedTypes[g.key] !== false;
                    const isLastGroup = gIdx === visibleGroups.length - 1;
                    const totalUsageCount = items.reduce((s, x) => s + Number(x.itemCount || 0), 0);
                    const totalExpenseAmt = items.reduce((s, x) => s + Number(x.totalAmount || 0), 0);

                    return (
                      <div
                        key={g.key}
                        style={{
                          position: "relative",
                          paddingBottom: isLastGroup ? 0 : 8,
                        }}
                      >
                        {/* Hide vertical root line past last group */}
                        {isLastGroup && (
                          <span
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              left: -15,
                              top: 18,
                              bottom: 0,
                              width: 3,
                              background: "#ffffff",
                            }}
                          />
                        )}

                        {/* Horizontal connector from root */}
                        <span
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            left: -14,
                            top: 17,
                            width: 12,
                            height: 1,
                            background: "#d9cbb8",
                          }}
                        />

                        {/* Parent Folder Row */}
                        <button
                          type="button"
                          onClick={() => toggleGroup(g.key)}
                          style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                            padding: "6px 10px",
                            borderRadius: 6,
                            border: "none",
                            background: isOpen ? "#f8f3eb" : "transparent",
                            cursor: "pointer",
                            textAlign: "left",
                            transition: "background 0.15s ease",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ color: "#8c7a6b", display: "inline-flex", width: 12 }}>
                              {isOpen ? <FaChevronDown size={10} /> : <FaChevronRight size={10} />}
                            </span>
                            <span style={{ color: g.accent, display: "inline-flex" }}>
                              {isOpen ? <FaFolderOpen size={15} /> : <FaFolder size={15} />}
                            </span>
                            <strong style={{ color: "#2b1d16", fontSize: "0.9rem" }}>
                              {g.label}
                            </strong>
                            <span
                              style={{
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                color: "#8c7a6b",
                              }}
                            >
                              ({items.length})
                            </span>
                          </div>

                          <span
                            style={{
                              fontSize: "0.76rem",
                              color: "#7c6252",
                              fontWeight: 500,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {g.key === "expense"
                              ? `${totalUsageCount} entries · ₹${totalExpenseAmt.toLocaleString("en-IN")}`
                              : g.key === "gallery"
                                ? `${totalUsageCount} photos`
                                : `${totalUsageCount} reviews`}
                          </span>
                        </button>

                        {/* Child Leaf Rows */}
                        {isOpen && (
                          <div
                            style={{
                              marginLeft: 24,
                              paddingLeft: 16,
                              borderLeft: "1px solid #d9cbb8",
                              marginTop: 2,
                            }}
                          >
                            {items.length === 0 ? (
                              <div
                                style={{
                                  position: "relative",
                                  padding: "6px 8px",
                                  fontSize: "0.8rem",
                                  color: "#9a8a7c",
                                  fontStyle: "italic",
                                }}
                              >
                                <span
                                  aria-hidden="true"
                                  style={{
                                    position: "absolute",
                                    left: -17,
                                    top: 15,
                                    bottom: 0,
                                    width: 3,
                                    background: "#ffffff",
                                  }}
                                />
                                <span
                                  aria-hidden="true"
                                  style={{
                                    position: "absolute",
                                    left: -16,
                                    top: 14,
                                    width: 14,
                                    height: 1,
                                    background: "#d9cbb8",
                                  }}
                                />
                                (empty)
                              </div>
                            ) : (
                              items.map((x, idx) => {
                                const active = x.isActive !== false;
                                const isLastItem = idx === items.length - 1;
                                return (
                                  <div
                                    key={x._id}
                                    style={{
                                      position: "relative",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      gap: 10,
                                      padding: "6px 10px",
                                      borderRadius: 6,
                                      borderBottom: isLastItem ? "none" : "1px solid #f2ebe0",
                                      opacity: active ? 1 : 0.6,
                                    }}
                                  >
                                    {/* Stop vertical line cleanly at last child */}
                                    {isLastItem && (
                                      <span
                                        aria-hidden="true"
                                        style={{
                                          position: "absolute",
                                          left: -17,
                                          top: 18,
                                          bottom: 0,
                                          width: 3,
                                          background: "#ffffff",
                                        }}
                                      />
                                    )}

                                    {/* Horizontal L-connector */}
                                    <span
                                      aria-hidden="true"
                                      style={{
                                        position: "absolute",
                                        left: -16,
                                        top: 17,
                                        width: 14,
                                        height: 1,
                                        background: "#d9cbb8",
                                      }}
                                    />

                                    {/* Node Label */}
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 8,
                                        minWidth: 0,
                                        flex: 1,
                                      }}
                                    >
                                      {x.type === "gallery" && x.cover ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={x.cover}
                                          alt={x.name}
                                          style={{
                                            width: 24,
                                            height: 24,
                                            borderRadius: 4,
                                            objectFit: "cover",
                                            border: "1px solid #e4d6c7",
                                            flexShrink: 0,
                                          }}
                                        />
                                      ) : (
                                        <span
                                          style={{
                                            color: g.accent,
                                            display: "inline-flex",
                                            flexShrink: 0,
                                          }}
                                        >
                                          {x.type === "expense" ? (
                                            <FaReceipt size={12} />
                                          ) : x.type === "gallery" ? (
                                            <FaImages size={12} />
                                          ) : (
                                            <FaFolder size={12} />
                                          )}
                                        </span>
                                      )}
                                      <span
                                        style={{
                                          fontWeight: 600,
                                          color: "#2b1d16",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {x.name}
                                      </span>
                                      {x.description && (
                                        <span
                                          title={x.description}
                                          style={{
                                            color: "#8c7a6b",
                                            fontSize: "0.78rem",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                          }}
                                        >
                                          — {x.description}
                                        </span>
                                      )}
                                    </div>

                                    {/* Inline Meta + Status + Actions */}
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 10,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {x.type === "expense" ? (
                                        <Link
                                          href="/admin/expenses"
                                          style={{
                                            fontSize: "0.76rem",
                                            color: "#7a1c1f",
                                            textDecoration: "none",
                                            fontWeight: 600,
                                            whiteSpace: "nowrap",
                                          }}
                                        >
                                          {x.itemCount || 0} · ₹{Number(x.totalAmount || 0).toLocaleString("en-IN")}
                                        </Link>
                                      ) : x.type === "gallery" ? (
                                        <Link
                                          href={`/admin/gallery/${encodeURIComponent(x.name)}`}
                                          style={{
                                            fontSize: "0.76rem",
                                            color: "#6b4f1d",
                                            textDecoration: "none",
                                            fontWeight: 600,
                                            whiteSpace: "nowrap",
                                          }}
                                        >
                                          {x.itemCount || 0} {x.itemCount === 1 ? "photo" : "photos"}
                                        </Link>
                                      ) : (
                                        <Link
                                          href="/admin/reviews"
                                          style={{
                                            fontSize: "0.76rem",
                                            color: "#1e40af",
                                            textDecoration: "none",
                                            fontWeight: 600,
                                            whiteSpace: "nowrap",
                                          }}
                                        >
                                          {x.itemCount || 0} {x.itemCount === 1 ? "review" : "reviews"}
                                        </Link>
                                      )}

                                      <span
                                        title={active ? "Active" : "Inactive"}
                                        style={{
                                          width: 7,
                                          height: 7,
                                          borderRadius: "50%",
                                          background: active ? "#16a34a" : "#94a3b8",
                                          display: "inline-block",
                                          flexShrink: 0,
                                        }}
                                      />

                                      <div className="cust-actions" style={{ gap: 4 }}>
                                        <button
                                          type="button"
                                          className="cust-btn cust-btn--edit cust-icon-btn"
                                          style={{ width: 26, height: 26 }}
                                          title="Edit category"
                                          aria-label="Edit category"
                                          onClick={() => {
                                            setEditRow(x);
                                            setEditName(x.name);
                                            setEditDesc(x.description || "");
                                            setEditErr("");
                                          }}
                                        >
                                          <FaEdit size={11} />
                                        </button>
                                        {x.type === "gallery" && (
                                          <Link
                                            href={`/admin/gallery/upload?category=${encodeURIComponent(x.name)}`}
                                            className="cust-btn cust-btn--activate cust-icon-btn"
                                            style={{ width: 26, height: 26 }}
                                            title={`Upload photos to ${x.name}`}
                                            aria-label={`Upload photos to ${x.name}`}
                                          >
                                            <FaCloudUploadAlt size={12} />
                                          </Link>
                                        )}
                                        <button
                                          type="button"
                                          className={`cust-btn cust-icon-btn ${
                                            active ? "cust-btn--deactivate" : "cust-btn--activate"
                                          }`}
                                          style={{ width: 26, height: 26 }}
                                          title={active ? "Hide category" : "Enable category"}
                                          aria-label={active ? "Hide category" : "Enable category"}
                                          onClick={() => handleToggle(x)}
                                        >
                                          {active ? <FaEyeSlash size={10} /> : <FaEye size={10} />}
                                        </button>
                                        <button
                                          type="button"
                                          className="cust-btn cust-btn--delete cust-icon-btn"
                                          style={{ width: 26, height: 26 }}
                                          title="Delete category"
                                          aria-label="Delete category"
                                          onClick={() => handleDelete(x)}
                                        >
                                          <FaTrash size={10} />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Edit Category Modal */}
      {editRow && (
        <div
          className="rev-modal-overlay"
          onClick={() => setEditRow(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit category"
        >
          <form
            className="rev-modal"
            onSubmit={handleSaveEdit}
            noValidate
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <strong style={{ color: "#3d2219", fontSize: "1rem" }}>
                Edit Category
              </strong>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setEditRow(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>

            <div style={{ padding: "18px 22px", display: "grid", gap: 14 }}>
              <div className="stg-field">
                <label className="stg-label">Category Name *</label>
                <input
                  className={`stg-input ${editErr ? "is-error" : ""}`}
                  value={editName}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditName(v);
                    setEditErr(validateName(v));
                  }}
                />
                {editErr && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {editErr}
                  </p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">Description</label>
                <input
                  className="stg-input"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <p className="stg-hint">
                {editRow.type === "expense"
                  ? "Renaming will automatically update all expenses inside this category."
                  : "Renaming will automatically update all photos inside this category."}
              </p>
            </div>

            <div className="rev-modal-foot">
              <button
                type="button"
                className="stg-btn-secondary"
                style={{ padding: "8px 14px", fontSize: "0.84rem" }}
                onClick={() => setEditRow(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="stg-btn-primary"
                disabled={savingEdit}
                style={{ padding: "8px 18px", fontSize: "0.84rem" }}
              >
                <FaSave size={12} />
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
