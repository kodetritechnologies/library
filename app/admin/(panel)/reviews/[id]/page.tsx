import ReviewEditForm from "@/components/admin/ReviewEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <ReviewEditForm id={id} />;
}
