import CustomerEditForm from "@/components/admin/CustomerEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <CustomerEditForm id={id} />;
}
