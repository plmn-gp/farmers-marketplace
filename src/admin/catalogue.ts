import {
  vegetablesDatasets,
  fruitsDatasets,
  fieldCropsDatasets,
  vineDatasets,
  livestockDatasets,
  beekeepingDatasets,
  farmStructureDatasets,
} from "../agri-data/datasets";
import { themes } from "../agri-data/themes";
const groups = [
  vegetablesDatasets,
  fruitsDatasets,
  fieldCropsDatasets,
  vineDatasets,
  livestockDatasets,
  beekeepingDatasets,
  farmStructureDatasets,
];
export const catalogue = groups.flatMap((datasets, index) =>
  datasets.map((dataset) => ({
    id: `${themes[index].slug}-${dataset.year}-${dataset.geoLevel}`,
    theme: themes[index],
    dataset,
  })),
);
export const sources = [
  ...new Map(
    catalogue.map(({ dataset }) => [dataset.source.file, dataset.source]),
  ).values(),
];
