import type { Dataset } from "./statistics";
export function selectDataset(datasets: Dataset[], level: string | null, year: string | null): Dataset {
  const defaultLevel = datasets.some((item) => item.geoLevel === "NUTS 2") ? "NUTS 2" : datasets[0].geoLevel;
  const available = datasets.filter((item) => item.geoLevel === (level ?? defaultLevel));
  const choices = available.length ? available : datasets.filter((item) => item.geoLevel === defaultLevel);
  return choices.find((item) => String(item.year) === year) ?? choices[0];
}
