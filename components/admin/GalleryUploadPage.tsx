"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaExclamationCircle,
  FaImages,
  FaTimes,
} from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

interface PendingFile {
  id: string;
  file: File;
  preview: string;
  title: string;
  status: "ready" | "uploading" | "done" | "error";
  error?: string;
}

function titleFromFilename(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 70)
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function GalleryUploadPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "";

  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [category, setCategory] = useState(initialCat);
  const [customCategory, setCustomCategory] = useState("");

  useEffect(() => {
    fetch("/api/categories?type=gallery&active=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const names: string[] = (j?.data || []).map((c: { name: string }) => c.name);
        setAvailableCategories(names);
        if (!initialCat && names.length > 0) {
          setCategory(names[0]);
        }
      })
      .catch(() => {});
  }, [initialCat]);
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploadingAll, setUploadingAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      files.forEach((f) => URL.revokeObjectURL(f.preview));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (!list.length) return;

    const added: PendingFile[] = [];
    for (const file of list) {
      if (!ALLOWED_TYPES.has(file.type)) {
        notifyError(`${file.name}: Only JPG, PNG, WebP or GIF allowed.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        notifyError(`${file.name}: Exceeds 5MB limit.`);
        continue;
      }
      added.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        preview: URL.createObjectURL(file),
        title: titleFromFilename(file.name) || "Library Photo",
        status: "ready",
      });
    }

    if (added.length > 0) {
      setFiles((prev) => [...prev, ...added]);
    }
  };

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  const updateTitle = (id: string, title: string) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, title } : f)));
  };

  const resolvedCategory =
    category === "__custom__" ? customCategory.trim() : category;

  const handleUploadAll = async () => {
    if (!resolvedCategory) {
      notifyError("Please enter a category name.");
      return;
    }

    const toUpload = files.filter((f) => f.status !== "done");
    if (toUpload.length === 0) {
      notifyError("Please select at least one photo to upload.");
      return;
    }

    setUploadingAll(true);
    let successCount = 0;

    for (const item of toUpload) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === item.id ? { ...f, status: "uploading", error: undefined } : f
        )
      );

      try {
        const fd = new FormData();
        fd.append("file", item.file);
        fd.append("alt", item.title || item.file.name);

        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok || !uploadData.url) {
          throw new Error(uploadData.message || "File upload failed");
        }

        const saveRes = await fetch("/api/gallery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: (item.title || "Library Photo").trim(),
            category: resolvedCategory,
            image: uploadData.url,
          }),
        });
        const saveData = await saveRes.json();
        if (!saveRes.ok) {
          throw new Error(saveData.message || "Could not save gallery item");
        }

        successCount += 1;
        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: "done" } : f))
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed";
        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id ? { ...f, status: "error", error: message } : f
          )
        );
      }
    }

    setUploadingAll(false);

    if (successCount > 0) {
      notifySuccess(
        `${successCount} ${successCount === 1 ? "photo" : "photos"} uploaded to "${resolvedCategory}"!`
      );
      if (successCount === toUpload.length) {
        router.push("/admin/gallery");
        router.refresh();
      }
    } else {
      notifyError("Failed to upload selected photos.");
    }
  };

  const pendingCount = files.filter((f) => f.status !== "done").length;

  return (
    <div className="stg-page" style={{ maxWidth: 1080 }}>
      <div>
        <Link
          href="/admin/gallery"
          className="stg-btn-secondary"
          style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}
        >
          <FaArrowLeft size={11} /> Back to Gallery
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaCloudUploadAlt />
          </div>
          <div>
            <h2 className="stg-hero-title">Upload Gallery Photos</h2>
            <p className="stg-hero-sub">
              Pick a category and upload multiple images at once. Edit titles before saving.
            </p>
          </div>
        </div>
        <span className="stg-status stg-status--gold">
          <span className="stg-status-dot" />
          {files.length} Selected
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaImages />
            Step 1 — Select Category
          </h3>
          <span>All uploaded images will go into this category</span>
        </div>

        <div className="stg-card-body">
          <div className="stg-grid">
            <div className="stg-field">
              <label className="stg-label">Gallery Category *</label>
              <select
                className="stg-select"
                value={
                  availableCategories.includes(category) || category === "__custom__"
                    ? category
                    : "__custom__"
                }
                disabled={uploadingAll}
                onChange={(e) => {
                  const val = e.target.value;
                  setCategory(val);
                  if (val !== "__custom__") setCustomCategory("");
                }}
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__custom__">+ New Custom Category</option>
              </select>
            </div>

            {(category === "__custom__" || (category !== "" && !availableCategories.includes(category))) && (
              <div className="stg-field">
                <label className="stg-label">Custom Category Name *</label>
                <input
                  className="stg-input"
                  placeholder="e.g. Events, Toppers, Hostel"
                  value={
                    category === "__custom__" ? customCategory : customCategory || category
                  }
                  disabled={uploadingAll}
                  onChange={(e) => {
                    setCategory("__custom__");
                    setCustomCategory(e.target.value);
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaCloudUploadAlt />
            Step 2 — Add Multiple Images
          </h3>
          <span>JPG, PNG, WebP, GIF • Max 5MB per image</span>
        </div>

        <div className="stg-card-body">
          <div
            className={`gal-dropzone ${dragOver ? "is-dragover" : ""}`}
            style={{ minHeight: 165 }}
            onClick={() => !uploadingAll && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (!uploadingAll) addFiles(e.dataTransfer.files);
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploadingAll}
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="gal-dropzone-empty">
              <span className="gal-dropzone-icon">
                <FaCloudUploadAlt size={24} />
              </span>
              <strong>Drag & drop multiple photos here, or click to browse</strong>
              <span>You can select 1, 5, 10+ images at once</span>
            </div>
          </div>

          {files.length > 0 && (
            <div className="gal-upload-grid">
              {files.map((item) => (
                <div key={item.id} className="gal-upload-item">
                  <div className="gal-upload-thumb-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.preview} alt={item.title} />
                    {item.status === "ready" && !uploadingAll && (
                      <button
                        type="button"
                        className="gal-upload-remove"
                        aria-label="Remove file"
                        onClick={() => removeFile(item.id)}
                      >
                        <FaTimes size={11} />
                      </button>
                    )}
                    {item.status === "done" && (
                      <span className="gal-upload-badge ok">
                        <FaCheckCircle size={11} /> Saved
                      </span>
                    )}
                    {item.status === "uploading" && (
                      <span className="gal-upload-badge wait">Uploading...</span>
                    )}
                    {item.status === "error" && (
                      <span className="gal-upload-badge err">
                        <FaExclamationCircle size={11} /> Failed
                      </span>
                    )}
                  </div>

                  <div className="gal-upload-meta">
                    <input
                      className="stg-input"
                      style={{ padding: "6px 9px", fontSize: "0.82rem" }}
                      value={item.title}
                      disabled={uploadingAll || item.status === "done"}
                      placeholder="Photo title"
                      onChange={(e) => updateTitle(item.id, e.target.value)}
                    />
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.72rem",
                        color: item.error ? "#b91c1c" : "#8b7263",
                        marginTop: 5,
                      }}
                    >
                      <span>{item.error || formatSize(item.file.size)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link
            href="/admin/gallery"
            className="stg-btn-secondary"
            style={{ textDecoration: "none" }}
          >
            Cancel
          </Link>

          <button
            type="button"
            className="stg-btn-primary"
            disabled={uploadingAll || pendingCount === 0}
            onClick={handleUploadAll}
          >
            <FaCloudUploadAlt size={14} />
            {uploadingAll
              ? "Uploading..."
              : `Upload ${pendingCount || ""} ${pendingCount === 1 ? "Photo" : "Photos"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
