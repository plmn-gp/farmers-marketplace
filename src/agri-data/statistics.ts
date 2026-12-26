export type Region = { code: string; name: string; provinces: string[]; provinceNames: string[] };

export type IndicatorId = "production" | "area" | "yield" | "planted-area" | "animals" | "holdings" | "colonies" | "uaa" | "average-uaa";

export type Indicator = {
  id: IndicatorId;
  name: string;
  /** The unit shown to the reader. */
  unit: string;
  unitName: string;
  /** Only totals have a meaningful share of the country. */
  kind: "total" | "average";
  /** Values are stored exactly as published, then multiplied by factor for display. */
  sourceUnit: string;
  factor: number;
  shareLabel?: string;
  note?: string;
  precision?: number;
};

export type Figures = {
  /** The country figure as printed by the source, never recomputed from the regions. */
  country: number | null;
  /** null marks a missing or confidential value. It is never shown as zero. */
  values: Record<string, number | null>;
};

export type Crop = { id: string; crop: string; productionScope: string } & Partial<Record<IndicatorId, Figures>>;

export type Dataset = {
  year: number;
  geoLevel: string;
  boundaryVersion: string;
  sector: string;
  itemLabel?: string;
  /** "unstated" when the source does not say whether its figures are final. */
  status: "final" | "preliminary" | "unstated";
  source: { name: string; url: string; file: string; publishedAt: string; importedAt: string };
  areaScope?: string;
  methodology?: string;
  qualityNotes?: string[];
  indicators: Indicator[];
  crops: Crop[];
};

export type Row = { code: string; name: string; value: number | null; share: number | null; level: number | null };

export const NO_DATA = "Няма публични данни";
export const CLASS_COUNT = 4;

export function classOf(value: number | null, breaks: number[]) {
  return value === null ? null : breaks.filter((lower) => value >= lower).length;
}

/**
 * Splits the values into up to four groups of similar size (natural breaks),
 * then puts each boundary on the roundest number between two groups.
 * Tries every split, which suits regions and provinces but not 265 municipalities.
 */
export function naturalBreaks(values: number[]): number[] {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const count = Math.min(CLASS_COUNT, sorted.length);
  if (count < 2) return [];
  const sums = [0], squares = [0];
  for (const value of sorted) {
    sums.push(sums.at(-1)! + value);
    squares.push(squares.at(-1)! + value * value);
  }
  const spread = (from: number, to: number) => {
    const sum = sums[to] - sums[from];
    return Math.max(0, squares[to] - squares[from] - sum * sum / (to - from));
  };
  const memo = new Map<string, { cost: number; cuts: number[] }>();
  const best = (from: number, groups: number): { cost: number; cuts: number[] } => {
    if (groups === 1) return { cost: spread(from, sorted.length), cuts: [] };
    const key = from + ":" + groups;
    const cached = memo.get(key);
    if (cached) return cached;
    let found = { cost: Infinity, cuts: [] as number[] };
    for (let cut = from + 1; cut <= sorted.length - groups + 1; cut++) {
      const rest = best(cut, groups - 1);
      const cost = spread(from, cut) + rest.cost;
      if (cost < found.cost) found = { cost, cuts: [cut, ...rest.cuts] };
    }
    memo.set(key, found);
    return found;
  };
  return best(0, count).cuts.map((cut) => roundestBetween(sorted[cut - 1], sorted[cut]));
}

/** The roundest number above low and up to high, nearest the middle when several tie. */
function roundestBetween(low: number, high: number) {
  const middle = (low + high) / 2;
  for (let power = 10 ** Math.ceil(Math.log10(high)); power >= 1; power /= 10) {
    for (const step of [power, power / 2]) {
      const near = Math.round(middle / step);
      const fits = [near, near - 1, near + 1].map((n) => n * step).filter((n) => n > low && n <= high);
      if (fits.length) return fits[0];
    }
  }
  return high;
}

/** Everything a map and table need for one crop and indicator, ordered from the highest value down. */
export function toView(crop: Crop, indicator: Indicator, regions: Region[]) {
  const figures = crop[indicator.id];
  if (!figures) throw new Error("Indicator unavailable for crop");
  const { country, values } = figures;
  const shown = (value: number | null | undefined) => (value == null ? null : value * indicator.factor);
  const known = regions.map((r) => shown(values[r.code])).filter((v) => v !== null);
  const breaks = known.length ? naturalBreaks(known) : [];
  const rows: Row[] = regions
    .map(({ code, name }) => {
      const value = shown(values[code]);
      const share = indicator.kind === "total" && value !== null && country ? values[code]! / country : null;
      return { code, name, value, share, level: classOf(value, breaks) };
    })
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  return { rows, breaks, country: shown(country) };
}

export function formatNumber(value: number, precision = 1) {
  return new Intl.NumberFormat("bg-BG", { maximumFractionDigits: precision, useGrouping: "always" }).format(value);
}

export function formatValue(value: number | null, unit: string, precision = 1) {
  return value === null ? NO_DATA : `${formatNumber(value, precision)}\u00a0${unit}`;
}

export function formatShare(share: number | null) {
  return share === null ? NO_DATA : `${(share * 100).toFixed(1).replace(".", ",")}%`;
}

export function legendLabels(breaks: number[]) {
  if (!breaks.length) return [];
  const n = breaks.map((value) => formatNumber(value));
  return ["под " + n[0], ...breaks.slice(1).map((_, i) => n[i] + " – под " + n[i + 1]), n.at(-1) + " и повече"];
}

/** Change from a reference observation; zero has no percentage baseline. */
export function historicalChange(before: number | null, after: number | null) {
  if (before === null || after === null) return { absolute: null, percent: null };
  return { absolute: after - before, percent: before === 0 ? null : (after - before) / before * 100 };
}

/** Compare published indicators after converting each edition to its display units. */
export function compareIndicators(a: Dataset, b: Dataset, cropId: string, regionA: string, regionB: string) {
  if (a.sector !== b.sector || a.geoLevel !== b.geoLevel || a.boundaryVersion !== b.boundaryVersion) return [];
  const first = a.crops.find((c) => c.id === cropId);
  const second = b.crops.find((c) => c.id === cropId);
  return b.indicators.flatMap((indicator) => {
    const previous = a.indicators.find((i) => i.id === indicator.id && i.unit === indicator.unit && i.kind === indicator.kind);
    const left = first?.[indicator.id], right = second?.[indicator.id];
    if (!previous || !left || !right || !comparableIndicator(a,b,cropId,indicator.id)) return [];
    const rawA = left.values[regionA], rawB = right.values[regionB];
    const valueA = rawA == null ? null : rawA * previous.factor;
    const valueB = rawB == null ? null : rawB * indicator.factor;
    const shareA = indicator.kind === "total" && rawA != null && left.country ? rawA / left.country : null;
    const shareB = indicator.kind === "total" && rawB != null && right.country ? rawB / right.country : null;
    return [{indicator,valueA,valueB,shareA,shareB,...historicalChange(valueA,valueB)}];
  });
}

/** Shared competition ranks: ties are 1,1,3; missing observations are unranked. */
export function regionalRank(values: Record<string, number | null>, code: string) {
  const known = Object.values(values).filter((v): v is number => v !== null && Number.isFinite(v));
  const value = values[code];
  return { rank: value == null ? null : 1 + known.filter((v) => v > value).length, count: known.length };
}

export function comparableIndicator(a: Dataset, b: Dataset, cropId: string, id: IndicatorId) {
  if (a.sector !== b.sector || a.geoLevel !== b.geoLevel || a.boundaryVersion !== b.boundaryVersion) return false;
  const first = a.indicators.find((i) => i.id === id), second = b.indicators.find((i) => i.id === id);
  if (!first || !second || first.unit !== second.unit || first.kind !== second.kind) return false;
  if (!a.crops.find((c) => c.id === cropId)?.[id] || !b.crops.find((c) => c.id === cropId)?.[id]) return false;
  const crosses2025 = (a.year >= 2025) !== (b.year >= 2025);
  if (crosses2025 && a.sector === "Полски култури" && cropId === "silage-maize") return false;
  if (crosses2025 && a.sector === "Зеленчуци" && cropId === "melons" && id === "production") return false;
  // Source units may differ (e.g. thousand heads versus heads); factors normalise them.
  return true;
}

export function formatRegionalRank(rank: number | null, metric: string) {
  if (rank === null) return "";
  const suffix = rank % 100 >= 10 && rank % 100 <= 20 ? "то"
    : ({1:"во",2:"ро",7:"мо",8:"мо"} as Record<number,string>)[rank % 10] ?? "то";
  return `${metric} · ${rank}-${suffix} място`;
}
