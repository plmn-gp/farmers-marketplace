export type Region = { code: string; name: string; provinces: string[]; provinceNames: string[] };

export type IndicatorId = "production" | "area" | "yield";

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
};

export type Figures = {
  /** The country figure as printed by the source, never recomputed from the regions. */
  country: number | null;
  /** null marks a missing or confidential value. It is never shown as zero. */
  values: Record<string, number | null>;
};

export type Crop = { id: string; crop: string; productionScope: string } & Record<IndicatorId, Figures>;

export type Dataset = {
  year: number;
  geoLevel: string;
  boundaryVersion: string;
  sector: string;
  /** "unstated" when the source does not say whether its figures are final. */
  status: "final" | "preliminary" | "unstated";
  source: { name: string; url: string; file: string; publishedAt: string; importedAt: string };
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
  const spread = (from: number, to: number) => {
    const part = sorted.slice(from, to);
    const mean = part.reduce((a, b) => a + b, 0) / part.length;
    return part.reduce((t, v) => t + (v - mean) ** 2, 0);
  };
  const best = (from: number, groups: number): { cost: number; cuts: number[] } => {
    if (groups === 1) return { cost: spread(from, sorted.length), cuts: [] };
    let found = { cost: Infinity, cuts: [] as number[] };
    for (let cut = from + 1; cut <= sorted.length - groups + 1; cut++) {
      const rest = best(cut, groups - 1);
      const cost = spread(from, cut) + rest.cost;
      if (cost < found.cost) found = { cost, cuts: [cut, ...rest.cuts] };
    }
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
  const { country, values } = crop[indicator.id];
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

export function formatNumber(value: number) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+$)/g, "\u00a0");
}

export function formatValue(value: number | null, unit: string) {
  return value === null ? NO_DATA : `${formatNumber(value)}\u00a0${unit}`;
}

export function formatShare(share: number | null) {
  return share === null ? NO_DATA : `${(share * 100).toFixed(1).replace(".", ",")}%`;
}

export function legendLabels(breaks: number[]) {
  if (!breaks.length) return [];
  const n = breaks.map(formatNumber);
  return [`под ${n[0]}`, ...breaks.slice(1).map((next) => formatNumber(next - 1)).map((upper, i) => `${n[i]} – ${upper}`), `${n.at(-1)} и повече`];
}
