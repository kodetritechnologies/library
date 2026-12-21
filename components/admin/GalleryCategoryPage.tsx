"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FaArrowLeft,
  FaCloudUploadAlt,
  FaEdit,
  FaExclamationCircle,
  FaEye,
  FaEyeSlash,
  FaImages,
  FaSave,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import { Badge, Table } from "@/components/ui";
import { confirmDelete } from "@/lib/helpers/confirm";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

interface GalleryItem {
  _id: string;
  name: string;
  category: string;
  image: string;
  isActive?: boolean;
}

export default function GalleryCategoryPage({ category }: { category: string }) {
  const router = useRouter();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories?type=gallery&active=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        setCategoryOptions((j?.data || []).map((c: { name: string }) => c.name));
      })
      .catch(() => {});
  }, []);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  // Rename category state
  const [catName, setCatName] = useState(category);
  const [catError, setCatError] = useState("");
  const [renaming, setRenaming] = useState(false);

  // Edit single photo modal state
  const [editItem, setEditItem] = useState<GalleryItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState(category);
  const [editErrors, setEditErrors] = useState<{ title?: string; category?: string }>({});
  const [savingItem, setSavingItem] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: "1",
        count: "200",
        category,
      });
      const res = await fetch(`/api/gallery?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      setItems(json?.data?.data || []);
    } catch {
      notifyError("Failed to load category images.");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load().catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleRenameCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (trimmed.length < 2) {
      setCatError("Category name must be at least 2 characters.");
      return;
    }
    if (trimmed.length > 60) {
      setCatError("Category name cannot exceed 60 characters.");
      return;
    }
    setCatError("");

    if (trimmed === category) {
      notifySuccess("Category name is unchanged.");
      return;
    }

    setRenaming(true);
    try {
      const res = await fetch("/api/gallery/category", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldCategory: category, newCategory: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Failed to rename category");
        return;
      }
      notifySuccess(data.message || `Category renamed to "${trimmed}"!`);
      router.replace(`/admin/gallery/${encodeURIComponent(trimmed)}`);
      router.refresh();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setRenaming(false);
    }
  };

  const openEditModal = (item: GalleryItem) => {
    setEditItem(item);
    setEditTitle(item.name || "");
    setEditCategory(item.category || category);
    setEditErrors({});
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    const title = editTitle.trim();
    const cat = editCategory.trim();
    const errs: { title?: string; category?: string } = {};

    if (title.length < 2) errs.title = "Title must be at least 2 characters.";
    else if (title.length > 80) errs.title = "Title cannot exceed 80 characters.";

    if (cat.length < 2) errs.category = "Category name is required.";
    else if (cat.length > 60) errs.category = "Category cannot exceed 60 characters.";

    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingItem(true);
    try {
      const res = await fetch(`/api/gallery/${editItem._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: title, category: cat }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Failed to update photo");
        return;
      }

      if (cat !== category) {
        setItems((prev) => prev.filter((x) => x._id !== editItem._id));
        notifySuccess(`Moved "${title}" to "${cat}"!`);
      } else {
        setItems((prev) =>
          prev.map((x) =>
            x._id === editItem._id ? { ...x, name: title, category: cat } : x
          )
        );
        notifySuccess("Photo updated successfully!");
      }
      setEditItem(null);
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSavingItem(false);
    }
  };

  const handleToggle = async (item: GalleryItem) => {
    const active = item.isActive !== false;
    setTogglingId(item._id);
    try {
      const res = await fetch(`/api/gallery/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !active }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Update failed");
        return;
      }
      setItems((prev) =>
        prev.map((x) => (x._id === item._id ? { ...x, isActive: !active } : x))
      );
      notifySuccess(!active ? "Image shown on website." : "Image hidden from website.");
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    const ok = await confirmDelete(`"${item.name}"`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/gallery/${item._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Delete failed");
        return;
      }
      setItems((prev) => prev.filter((x) => x._id !== item._id));
      if (lightbox?._id === item._id) setLightbox(null);
      notifySuccess("Image deleted successfully!");
    } catch {
      notifyError("Network error. Please try again.");
    }
  };

  return (
    <div className="stg-page" style={{ maxWidth: 1080 }}>
      <div>
        <Link
          href="/admin/gallery"
          className="stg-btn-secondary"
          style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}
        >
          <FaArrowLeft size={11} /> Back to Categories
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaImages />
          </div>
          <div>
            <h2 className="stg-hero-title">{category}</h2>
            <p className="stg-hero-sub">
              Rename this category or edit photo titles and visibility below.
            </p>
          </div>
        </div>

        <Link
          href={`/admin/gallery/upload?category=${encodeURIComponent(category)}`}
          className="stg-btn-primary"
          style={{
            textDecoration: "none",
            background: "linear-gradient(135deg, #f4c978 0%, #d4a853 100%)",
            color: "#3d0608",
          }}
        >
          <FaCloudUploadAlt size={15} />
          Add Photos
        </Link>
      </div>

      {/* Rename Category Card */}
      <form className="stg-card" onSubmit={handleRenameCategory} noValidate>
        <div className="stg-card-head">
          <h3>
            <FaEdit />
            Category Details
          </h3>
          <span>Renaming updates all {items.length} photos in this category</span>
        </div>

        <div className="stg-card-body">
          <div className="stg-input-wrap" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <input
                className={`stg-input ${catError ? "is-error" : ""}`}
                placeholder="Category name"
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  const v = e.target.value.trim();
                  if (v.length < 2) setCatError("Category name must be at least 2 characters.");
                  else if (v.length > 60) setCatError("Category name cannot exceed 60 characters.");
                  else setCatError("");
                }}
              />
              {catError && (
                <p className="stg-field-error" style={{ marginTop: 6 }}>
                  <FaExclamationCircle size={11} />
                  {catError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="stg-btn-primary"
              disabled={renaming || items.length === 0}
              style={{ flexShrink: 0 }}
            >
              <FaSave size={13} />
              {renaming ? "Saving..." : "Rename Category"}
            </button>
          </div>
        </div>
      </form>

      {/* Photos Table */}
      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaImages />
            Photos in {category}
            <span className="gal-cat-count">{items.length}</span>
          </h3>
          <span>Click any thumbnail to preview full size</span>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading photos...</p>
          ) : (
            <Table
              rows={items}
              empty={`No photos in "${category}" yet.`}
              cols={[
                {
                  h: "Photo",
                  r: (item) => (
                    <button
                      type="button"
                      className="gal-thumb-link"
                      style={{ padding: 0, cursor: "pointer", background: "transparent" }}
                      title="Preview image"
                      aria-label={`Preview ${item.name}`}
                      onClick={() => setLightbox(item)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image} alt={item.name} className="gal-thumb" />
                    </button>
                  ),
                },
                {
                  h: "Title",
                  r: (item) => (
                    <div className="cust-member-meta">
                      <span className="cust-member-name">{item.name}</span>
                      {item.image && <span className="gal-path">{item.image}</span>}
                    </div>
                  ),
                },
                {
                  h: "Status",
                  r: (item) => (
                    <Badge text={item.isActive !== false ? "Active" : "Inactive"} />
                  ),
                },
                {
                  h: "Actions",
                  r: (item) => {
                    const active = item.isActive !== false;
                    const busy = togglingId === item._id;
                    return (
                      <div className="cust-actions">
                        <button
                          type="button"
                          className="cust-btn cust-btn--edit cust-icon-btn"
                          title="Edit title / category"
                          aria-label="Edit title or category"
                          onClick={() => openEditModal(item)}
                        >
                          <FaEdit size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={`cust-btn cust-icon-btn ${
                            active ? "cust-btn--deactivate" : "cust-btn--activate"
                          }`}
                          title={active ? "Hide from website" : "Show on website"}
                          aria-label={active ? "Hide from website" : "Show on website"}
                          onClick={() => handleToggle(item)}
                        >
                          {active ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                        </button>
                        <button
                          type="button"
                          className="cust-btn cust-btn--delete cust-icon-btn"
                          title="Delete photo"
                          aria-label="Delete photo"
                          onClick={() => handleDelete(item)}
                        >
                          <FaTrash size={11} />
                        </button>
                      </div>
                    );
                  },
                },
              ]}
            />
          )}
        </div>
      </div>

      {/* Edit Photo Modal */}
      {editItem && (
        <div
          className="rev-modal-overlay"
          onClick={() => setEditItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit photo"
        >
          <form
            className="rev-modal"
            onSubmit={handleSaveItem}
            noValidate
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <strong style={{ color: "#3d2219", fontSize: "1rem" }}>
                Edit Photo Details
              </strong>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setEditItem(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>

            <div style={{ padding: "18px 22px", display: "grid", gap: 14 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={editItem.image}
                alt={editTitle}
                style={{
                  width: "100%",
                  height: 165,
                  objectFit: "cover",
                  borderRadius: 12,
                  border: "1px solid #e4d6c7",
                }}
              />

              <div className="stg-field">
                <label className="stg-label">Photo Title *</label>
                <input
                  className={`stg-input ${editErrors.title ? "is-error" : ""}`}
                  value={editTitle}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditTitle(v);
                    setEditErrors((prev) => ({
                      ...prev,
                      title:
                        v.trim().length < 2
                          ? "Title must be at least 2 characters."
                          : v.trim().length > 80
                            ? "Title cannot exceed 80 characters."
                            : undefined,
                    }));
                  }}
                />
                {editErrors.title && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {editErrors.title}
                  </p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">Category *</label>
                <input
                  list="gallery-categories-list"
                  className={`stg-input ${editErrors.category ? "is-error" : ""}`}
                  value={editCategory}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditCategory(v);
                    setEditErrors((prev) => ({
                      ...prev,
                      category:
                        v.trim().length < 2
                          ? "Category name is required."
                          : v.trim().length > 60
                            ? "Category cannot exceed 60 characters."
                            : undefined,
                    }));
                  }}
                />
                <datalist id="gallery-categories-list">
                  {categoryOptions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                {editErrors.category && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {editErrors.category}
                  </p>
                )}
              </div>
            </div>

            <div className="rev-modal-foot">
              <button
                type="button"
                className="stg-btn-secondary"
                style={{ padding: "8px 14px", fontSize: "0.84rem" }}
                onClick={() => setEditItem(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="stg-btn-primary"
                disabled={savingItem}
                style={{ padding: "8px 18px", fontSize: "0.84rem" }}
              >
                <FaSave size={12} />
                {savingItem ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full Preview Lightbox */}
      {lightbox && (
        <div
          className="rev-modal-overlay"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.name}
        >
          <div
            className="rev-modal"
            style={{ maxWidth: 720 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <div>
                <strong style={{ color: "#3d2219", fontSize: "1rem" }}>
                  {lightbox.name}
                </strong>
                <div>
                  <span className="cust-exam-tag" style={{ marginTop: 4 }}>
                    {lightbox.category}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close preview"
                onClick={() => setLightbox(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>
            <div style={{ padding: 18, background: "#1e0709" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.image}
                alt={lightbox.name}
                style={{
                  display: "block",
                  width: "100%",
                  maxHeight: "65vh",
                  objectFit: "contain",
                  borderRadius: 10,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
