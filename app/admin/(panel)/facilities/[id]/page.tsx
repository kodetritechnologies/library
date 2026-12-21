import FacilityEditForm from "@/components/admin/FacilityEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditFacilityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <FacilityEditForm id={id} />;
}
