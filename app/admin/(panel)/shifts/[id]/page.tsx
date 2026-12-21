import ShiftEditForm from "@/components/admin/ShiftEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditShiftPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  return <ShiftEditForm id={id} />;
}
