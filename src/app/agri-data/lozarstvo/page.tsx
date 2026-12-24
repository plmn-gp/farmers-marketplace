import type { Metadata } from "next";
import { Suspense } from "react";
import { vineDatasets } from "@/agri-data/datasets";
import { geographies } from "@/agri-data/geography";
import { LinkedStatisticsMap, StatisticsMap } from "@/agri-data/statistics-map";
export const metadata: Metadata = {
  title: "Лозарство по райони | Agri Data",
  description: "Винени и десертни сортове грозде · 2019–2025 г. По официални данни на МЗХ.",
};
export default function ThemePage() {
  const datasets = vineDatasets;
  const props = { dataset: datasets[0], datasets, ...geographies["NUTS 2"] };
  return <Suspense fallback={<StatisticsMap {...props} />}><LinkedStatisticsMap {...props} /></Suspense>;
}
