import type { Metadata } from "next";
import { AtlasHomepage } from "@/agri-data/homepage";
import { publishedContent } from "@/agri-data/site-content";
export const metadata: Metadata = {
  title: publishedContent.seoTitle,
  description: publishedContent.seoDescription,
};
export default function AgriDataHome() {
  return <AtlasHomepage content={publishedContent} />;
}
