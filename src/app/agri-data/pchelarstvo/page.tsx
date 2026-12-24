import type { Metadata } from "next";
import { Suspense } from "react";
import { beekeepingDatasets } from "@/agri-data/datasets";
import { geographies } from "@/agri-data/geography";
import { LinkedStatisticsMap, StatisticsMap } from "@/agri-data/statistics-map";
export const metadata: Metadata = {
  title: "Пчеларство по райони | Agri Data",
  description: "Стопанства, пчелни семейства и добит мед · 2019–2025 г. По официални данни на МЗХ.",
};
export default function ThemePage() {
  const datasets = beekeepingDatasets;
  const props = { dataset: datasets[0], datasets, ...geographies["NUTS 2"] };
  return <Suspense fallback={<StatisticsMap {...props} />}><LinkedStatisticsMap {...props} /></Suspense>;
}
