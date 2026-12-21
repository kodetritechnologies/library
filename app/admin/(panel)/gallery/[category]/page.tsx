import GalleryCategoryPage from "@/components/admin/GalleryCategoryPage";
import { requireAdmin } from "@/lib/auth";

export default async function GalleryCategoryRoute({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  await requireAdmin();
  const { category } = await params;
  return <GalleryCategoryPage category={decodeURIComponent(category)} />;
}
