import NoticeEditForm from "@/components/admin/NoticeEditForm";
import { requireAdmin } from "@/lib/auth";

export default async function EditNoticePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  return <NoticeEditForm id={id} />;
}
