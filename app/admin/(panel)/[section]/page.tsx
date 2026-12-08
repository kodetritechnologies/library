import { notFound } from "next/navigation";
import Manager from "@/components/admin/Manager";
import { PageHead } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { SECTIONS } from "@/lib/admin-nav";

export default async function Page({ params }: { params: { section: string } }) {
  await requireAdmin();
  const s = SECTIONS.find((x) => x.slug === params.section);
  if (!s) notFound();
  return <><PageHead title={s.label} /><Manager kind={s.kind} name={s.name} /></>;
}
