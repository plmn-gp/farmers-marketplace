import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { adminConfig } from "@/admin/config";
import { requireStaff } from "@/admin/auth";
import { CONTENT_KEY, validateContent } from "@/agri-data/site-content";
import { AtlasHomepage } from "@/agri-data/homepage";
import AgriDataLayout from "../../agri-data/layout";
export const metadata: Metadata = {
  title: "Частен преглед · Agri Data",
  robots: { index: false, follow: false },
};
export const instant = false;
async function Preview({ params }: { params: Promise<{ revision: string }> }) {
  await connection();
  if (!adminConfig()) redirect("/admin/login");
  const { client } = await requireStaff();
  const { revision } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(revision)) notFound();
  const { data, error } = await client
    .from("atlas_revisions")
    .select("payload")
    .eq("id", revision)
    .eq("dataset_key", CONTENT_KEY)
    .maybeSingle<{ payload: { document: unknown } }>();
  if (error) throw new Error("Прегледът не може да бъде зареден.");
  if (!data) notFound();
  const content = validateContent(data.payload.document);
  return (
    <>
      <aside className="bg-yellow-100 p-4 text-center text-black">
        Частен преглед на чернова · публичният сайт не е променен.{" "}
        <Link href="/admin/content" className="underline">
          Към редактора
        </Link>
      </aside>
      <AgriDataLayout params={Promise.resolve({})}>
        <AtlasHomepage content={content} />
      </AgriDataLayout>
    </>
  );
}
export default function Page(props: { params: Promise<{ revision: string }> }) {
  return (
    <Suspense fallback={<p role="status">Зареждане на частния преглед…</p>}>
      <Preview {...props} />
    </Suspense>
  );
}
