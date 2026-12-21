import { requireCustomer } from "@/lib/auth";
import StudentLockerCabinet from "@/components/dashboard/StudentLockerCabinet";

export const dynamic = "force-dynamic";

export default async function StudentLockerPage() {
  await requireCustomer();
  return <StudentLockerCabinet />;
}
