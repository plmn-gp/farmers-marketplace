import type { Metadata } from "next";
import { Suspense } from "react";
import { livestockDatasets } from "@/agri-data/datasets";
import { geographies } from "@/agri-data/geography";
import { LinkedStatisticsMap, StatisticsMap } from "@/agri-data/statistics-map";
export const metadata: Metadata = {
  title: "Животновъдство по райони | Agri Data",
  description: "Говеда, млечни крави, биволи, свине, овце и кози · 2019–2025 г. По официални данни на МЗХ.",
};
export default function ThemePage() {
  const datasets = livestockDatasets;
  const props = { dataset: datasets[0], datasets, ...geographies["NUTS 2"] };
  return <Suspense fallback={<StatisticsMap {...props} />}><LinkedStatisticsMap {...props} /></Suspense>;
}
