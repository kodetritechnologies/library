import CouponEditForm from "@/components/admin/CouponEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  return <CouponEditForm id={id} />;
}
