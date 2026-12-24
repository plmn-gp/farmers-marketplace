import type { Metadata } from "next";
import { Suspense } from "react";
import { vegetablesDatasets } from "@/agri-data/datasets";
import { geographies } from "@/agri-data/geography";
import { LinkedStatisticsMap, StatisticsMap } from "@/agri-data/statistics-map";
export const metadata: Metadata = {
  title: "Зеленчуци по райони | Agri Data",
  description: "Официални земеделски данни от 2019 до 2025 г. с карта, таблица и източници.",
};
export default function ThemePage() {
  const datasets = vegetablesDatasets;
  const props = { dataset: datasets[0], datasets, ...geographies["NUTS 2"], geographies };
  return <Suspense fallback={<StatisticsMap {...props} />}><LinkedStatisticsMap {...props} /></Suspense>;
}
