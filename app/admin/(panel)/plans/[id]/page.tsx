import PlanEditForm from "@/components/admin/PlanEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditPlanPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  return <PlanEditForm id={id} />;
}
