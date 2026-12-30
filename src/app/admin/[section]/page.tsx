import { AdminScreen } from "@/admin/screen";
export const instant = false;
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <AdminScreen slug={(await params).section} searchParams={searchParams} />
  );
}
