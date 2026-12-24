import type { Metadata } from "next";
import { Suspense } from "react";
import boundaries from "@/agri-data/data/nuts2-boundaries.json";
import regions from "@/agri-data/data/regions.json";
import vegetables from "@/agri-data/data/vegetables-2025.json";
import { toShapes } from "@/agri-data/projection";
import { LinkedStatisticsMap, StatisticsMap } from "@/agri-data/statistics-map";
import type { Dataset } from "@/agri-data/statistics";

export const metadata: Metadata = {
  title: "Зеленчуци по райони, 2025 г. | Agri Data",
  description: "Карта и таблица с производството, площите и средните добиви на зеленчуци в шестте статистически района на България по данни на МЗХ.",
};

export default function VegetablesPage() {
  const props = { dataset: vegetables as Dataset, regions, map: toShapes(boundaries) };
  return (
    <Suspense fallback={<StatisticsMap {...props} />}>
      <LinkedStatisticsMap {...props} />
    </Suspense>
  );
}
