import { AdminScreen } from "@/admin/screen";
export const instant = false;
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; denied?: string }>;
}) {
  return <AdminScreen slug="" searchParams={searchParams} />;
}
