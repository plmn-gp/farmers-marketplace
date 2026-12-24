import type { Metadata } from "next";
import { Suspense } from "react";
import { farmStructureDatasets } from "@/agri-data/datasets";
import { geographies } from "@/agri-data/geography";
import { LinkedStatisticsMap, StatisticsMap } from "@/agri-data/statistics-map";
export const metadata: Metadata = {
  title: "Структура на стопанствата по райони | Agri Data",
  description: "Брой стопанства, използвана и средна площ · 2020 и 2023 г. По официални данни на МЗХ.",
};
export default function ThemePage() {
  const datasets = farmStructureDatasets;
  const props = { dataset: datasets[0], datasets, ...geographies["NUTS 2"] };
  return <Suspense fallback={<StatisticsMap {...props} />}><LinkedStatisticsMap {...props} /></Suspense>;
}
