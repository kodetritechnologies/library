"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FaCloudUploadAlt,
  FaEdit,
  FaFolderOpen,
  FaImages,
  FaSearch,
} from "react-icons/fa";
import { Badge, Table } from "@/components/ui";
import { notifyError } from "@/lib/helpers/toast";

interface CategorySummary {
  _id: string;
  name: string;
  isActive?: boolean;
  itemCount?: number;
  activeItemCount?: number;
  cover?: string;
}

export default function GalleryManager() {
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/categories?type=gallery&withCounts=true", {
        cache: "no-store",
      });
      const json = await res.json();
      setCategories(json?.data || []);
    } catch {
      notifyError("Failed to load gallery categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load().catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) =>
      q ? c.name.toLowerCase().includes(q) : true
    );
  }, [categories, search]);

  return (
    <div className="stg-page" style={{ maxWidth: 1080 }}>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaImages />
          </div>
          <div>
            <h2 className="stg-hero-title">Gallery Manager</h2>
            <p className="stg-hero-sub">
              Categories load dynamically from the Categories module. Click Edit to manage photos inside any category.
            </p>
          </div>
        </div>

        <div className="stg-btn-row">
          <Link
            href="/admin/categories"
            className="stg-btn-secondary"
            style={{ textDecoration: "none" }}
          >
            <FaFolderOpen size={13} />
            Manage Categories
          </Link>
          <Link
            href="/admin/gallery/upload"
            className="stg-btn-primary"
            style={{
              textDecoration: "none",
              background: "linear-gradient(135deg, #f4c978 0%, #d4a853 100%)",
              color: "#3d0608",
            }}
          >
            <FaCloudUploadAlt size={15} />
            Upload Photos
          </Link>
        </div>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaImages />
            All Categories
            <span className="gal-cat-count">{rows.length}</span>
          </h3>
          <div className="gal-search-wrap" style={{ minWidth: 220 }}>
            <FaSearch size={12} className="gal-search-icon" />
            <input
              className="stg-input"
              style={{ padding: "7px 12px 7px 32px", fontSize: "0.84rem" }}
              placeholder="Search category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading categories...</p>
          ) : (
            <Table
              rows={rows}
              empty="No categories found. Add one in Categories."
              cols={[
                {
                  h: "Category",
                  r: (x) => (
                    <div className="cust-member">
                      {x.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={x.cover}
                          alt={x.name}
                          className="gal-thumb"
                          style={{
                            width: 68,
                            height: 44,
                            borderRadius: 10,
                            border: "1px solid #e4d6c7",
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <span
                          className="gal-thumb-empty"
                          style={{ width: 68, height: 44 }}
                        >
                          <FaImages size={15} />
                        </span>
                      )}
                      <span className="cust-member-name">{x.name}</span>
                    </div>
                  ),
                },
                {
                  h: "Images",
                  r: (x) => (
                    <span className="cust-exam-tag">
                      {x.itemCount || 0} {x.itemCount === 1 ? "Photo" : "Photos"}
                    </span>
                  ),
                },
                {
                  h: "Status",
                  r: (x) => (
                    <Badge text={x.isActive !== false ? "Active" : "Inactive"} />
                  ),
                },
                {
                  h: "Actions",
                  r: (x) => (
                    <div className="cust-actions">
                      <Link
                        href={`/admin/gallery/${encodeURIComponent(x.name)}`}
                        className="cust-btn cust-btn--edit cust-icon-btn"
                        title={`Manage ${x.name} photos`}
                        aria-label={`Manage ${x.name} photos`}
                      >
                        <FaEdit size={13} />
                      </Link>
                      <Link
                        href={`/admin/gallery/upload?category=${encodeURIComponent(x.name)}`}
                        className="cust-btn cust-btn--activate cust-icon-btn"
                        title={`Upload photos to ${x.name}`}
                        aria-label={`Upload photos to ${x.name}`}
                      >
                        <FaCloudUploadAlt size={14} />
                      </Link>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
