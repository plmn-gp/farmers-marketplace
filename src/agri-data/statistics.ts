export type Region = { code: string; name: string; provinces: string[]; provinceNames: string[] };

export type Series = {
  id: string;
  crop: string;
  /** What the figure covers, in the words the reader sees. */
  scope: string;
  /** Lower bounds of every colour class after the first. */
  breaks: number[];
  /** The country total as printed by the source, never recomputed from the regions. */
  publishedTotal: number | null;
  /** null marks a missing or confidential value. It is never shown as zero. */
  values: Record<string, number | null>;
};

export type Dataset = {
  year: number;
  geoLevel: string;
  boundaryVersion: string;
  sector: string;
  indicator: string;
  unit: string;
  /** "unstated" when the source does not say whether its figures are final. */
  status: "final" | "preliminary" | "unstated";
  source: { name: string; url: string; file: string; publishedAt: string; importedAt: string };
  crops: Series[];
};

export type Row = { code: string; name: string; value: number | null; share: number | null; level: number | null };

export const NO_DATA = "Няма публични данни";

export function classOf(value: number | null, breaks: number[]) {
  return value === null ? null : breaks.filter((lower) => value >= lower).length;
}

/** Rows ordered from the highest value down, with regions without data last. */
export function toRows(series: Series, regions: Region[]): Row[] {
  const total = series.publishedTotal;
  return regions
    .map(({ code, name }) => {
      const value = series.values[code] ?? null;
      return { code, name, value, share: value === null || !total ? null : value / total, level: classOf(value, series.breaks) };
    })
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
}

export function formatNumber(value: number) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+$)/g, "\u00a0");
}

export function formatValue(value: number | null, unit: string) {
  return value === null ? NO_DATA : `${formatNumber(value)}\u00a0${unit}`;
}

export function formatShare(share: number | null) {
  return share === null ? NO_DATA : `${(share * 100).toFixed(1).replace(".", ",")}%`;
}

export function legendLabels(breaks: number[], unit: string) {
  const n = breaks.map(formatNumber);
  return [`под ${n[0]} ${unit}`, ...n.slice(1).map((upper, i) => `${n[i]} – под ${upper} ${unit}`), `${n.at(-1)} ${unit} и повече`];
}
