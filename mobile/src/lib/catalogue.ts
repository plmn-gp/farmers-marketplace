// The listings buyers see. One place decides what is public, how it is sold, what matches the filters
// and in what order it comes; screens only show the answer. Pure functions: no network here.
import { categories, type Category, type Farmer } from '../data/farmers.ts';
import { countsByRegion, inScope, sellerOrder, type Scope } from './discovery.ts';
import { amountText } from './requests.ts';

export type Mode = 'retail' | 'wholesale' | 'all';
export type Sort = 'default' | 'newest' | 'price' | 'nearest';

export type Listing = {
  id: string; seller: Farmer; name: string; category: Exclude<Category, 'Всички'>;
  // The listing alone says how it is sold. A product sold both ways has two listings.
  wholesale: boolean;
  unit: string; minimum: number; cents: number; updated: number; available: boolean;
  // photo names a bundled picture; photoUrl is an uploaded one. Neither means "Няма снимка".
  photo: string; photoUrl?: string;
  // Fictional: shown for illustration, never requested.
  sample: boolean;
  // Paused, unconfirmed or from an unapproved farm. The server sends these only to the farm's own members.
  hidden?: boolean;
};
export type Catalogue = { farmers: Farmer[]; listings: Listing[]; regionNames: Readonly<Record<string, string>> };

export type Filters = { query: string; category: Category; mode: Mode; available: boolean; delivery: boolean };
export const noFilters: Filters = { query: '', category: 'Всички', mode: 'all', available: false, delivery: false };
// Buyers start with what they can buy in small amounts.
export const startFilters: Filters = { ...noFilters, mode: 'retail' };

const words = (query: string) => query.toLocaleLowerCase('bg').split(/\s+/).filter(Boolean);

function matcher(f: Filters, regionNames: Catalogue['regionNames']) {
  const tokens = words(f.query);
  return (p: Listing) => {
    if (f.mode !== 'all' && p.wholesale !== (f.mode === 'wholesale')) return false;
    if (f.category !== 'Всички' && p.category !== f.category) return false;
    if (f.available && !p.available) return false;
    // Delivery is arranged with the farm, not per product.
    if (f.delivery && !p.seller.offers_delivery) return false;
    const text = [p.name, p.category, p.seller.name, p.seller.location, regionNames[p.seller.regionCode]].join(' ').toLocaleLowerCase('bg');
    return tokens.every((t) => text.includes(t));
  };
}

// Everything the market and the map show for a search, its filters and a place.
export function browse(catalogue: Catalogue, filters: Filters, scope: Scope, chosen: Sort) {
  const listings = catalogue.listings.filter((p) => !p.hidden).filter(matcher(filters, catalogue.regionNames));
  const matches = [...new Set(listings.map((p) => p.seller))];
  const sellers = sellerOrder(inScope(matches, scope), listings, scope);
  // Relevance means something only for a search, and distance only around a place.
  const sort: Sort = chosen === 'nearest' ? (scope.kind === 'near' ? 'nearest' : 'newest')
    : chosen === 'default' && !filters.query.trim() ? 'newest' : chosen;
  return {
    listings, sellers, sort,
    // Provinces are counted for the whole country, so the map can offer the next place.
    counts: countsByRegion(matches),
    items: sorted(sellers.flatMap((f) => listings.filter((p) => p.seller === f)), sort, filters.query),
  };
}

// One farm's public listings that pass the filters, and how many more the filters hide.
export function listingsOf(catalogue: Catalogue, farmerId: string, filters: Filters = noFilters) {
  const all = catalogue.listings.filter((p) => !p.hidden && p.seller.id === farmerId);
  const shown = all.filter(matcher(filters, catalogue.regionNames));
  return { shown, hidden: all.length - shown.length };
}
export function hiddenText(hidden: number, more: boolean): string {
  const text = hidden === 1 ? '1 обява е скрита от филтрите' : `${hidden} обяви са скрити от филтрите`;
  return more ? 'Още ' + text : text;
}

// Any listing the app has loaded, also the farm's own hidden ones: requests still show their pictures.
export const findListing = (catalogue: Catalogue, id: string | null | undefined) => catalogue.listings.find((p) => p.id === id);

// Filters travel in the link to a producer, so that screen matches the one the buyer came from.
export function filterParams(f: Filters): Record<string, string> {
  const out: Record<string, string> = {};
  if (f.query.trim()) out.query = f.query.trim();
  if (f.category !== 'Всички') out.category = f.category;
  if (f.mode !== 'all') out.mode = f.mode;
  if (f.available) out.available = '1';
  if (f.delivery) out.delivery = '1';
  return out;
}
export function filtersFrom(params: Record<string, string | string[] | undefined>): Filters {
  const one = (key: string) => { const v = params[key]; return (Array.isArray(v) ? v[0] : v) ?? ''; };
  const mode = one('mode');
  return {
    query: one('query'), category: categories.find((name) => name === one('category')) ?? 'Всички',
    mode: mode === 'retail' || mode === 'wholesale' ? mode : 'all',
    available: one('available') === '1', delivery: one('delivery') === '1',
  };
}

export const money = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €';
export const price = (p: Listing) => money(p.cents) + '/' + p.unit;
export const quantity = (p: Pick<Listing, 'unit'>, n: number) => amountText(n, p.unit);
export const saleText = (p: Pick<Listing, 'wholesale' | 'unit' | 'minimum'>) =>
  (p.wholesale ? 'На едро от ' + quantity(p, p.minimum) : 'На дребно');

function sorted(items: Listing[], sort: Sort, query: string) {
  if (sort === 'default') {
    const terms = words(query);
    const score = (p: Listing) => terms.filter((t) => p.name.toLocaleLowerCase('bg').includes(t)).length;
    return [...items].sort((a, b) => score(b) - score(a) || Number(b.available) - Number(a.available));
  }
  if (sort === 'newest') return [...items].sort((a, b) => b.updated - a.updated);
  if (sort === 'price') return [...items].sort((a, b) => a.unit.localeCompare(b.unit, 'bg') || a.cents - b.cents);
  return items;
}
