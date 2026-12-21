import { Suspense } from "react";
import GalleryUploadPage from "@/components/admin/GalleryUploadPage";
import { requireAdmin } from "@/lib/auth";

export default async function UploadGalleryRoute() {
  await requireAdmin();
  return (
    <Suspense fallback={<p className="d-empty">Loading uploader...</p>}>
      <GalleryUploadPage />
    </Suspense>
  );
}
