// Turns Supabase rows into the Farmer and Listing shapes the map and catalogue already use,
// so screens do not depend on where the data comes from. Pure functions: no network here.
import type { Category, Farmer } from '../data/farmers';
import type { Listing, Mode } from './catalogue';

type Sales = 'retail' | 'wholesale' | 'both';
export type FarmRow = {
  id: string; name: string; description: string; settlement: string; region_code: string;
  sales: Sales; public_point: string;
  offers_pickup?: boolean; offers_delivery?: boolean; market_note?: string | null;
};
export type ListingRow = {
  id: string; farm_id: string; title: string; price_cents: number; unit: string; min_quantity: number;
  wholesale: boolean; availability: string; offers_delivery: boolean; confirmed_at: string;
  category: { name_bg: string } | null;
  listing_photos: { storage_path: string; sort: number }[];
};
export type Market = { farmers: Farmer[]; offers: Listing[] };

// PostgREST returns PostGIS points as hex EWKB: byte order, type (with an SRID flag), SRID, x, y.
export function pointFromEwkb(hex: string): [number, number] {
  const bytes = new Uint8Array(hex.match(/../g)!.map((b) => parseInt(b, 16)));
  const view = new DataView(bytes.buffer);
  const little = bytes[0] === 1;
  const type = view.getUint32(1, little);
  const offset = 5 + (type & 0x20000000 ? 4 : 0);
  return [view.getFloat64(offset, little), view.getFloat64(offset + 8, little)];
}

// "fixtures/Tomato.jpg" points at a bundled photo; anything else is an uploaded file. No photo gives an empty key,
// which the screens show as "Няма снимка".
const firstPhoto = (rows: ListingRow['listing_photos']) => [...rows].sort((a, b) => a.sort - b.sort)[0]?.storage_path ?? '';
const photoKey = (path: string) => (path.startsWith('fixtures/') ? path.slice(9).replace(/\.jpg$/, '') : '');

// photoBase is the public URL of the listing-photos bucket, e.g. <project>/storage/v1/object/public/listing-photos/
export function toMarket(farmRows: FarmRow[], listingRows: ListingRow[], photoBase = ''): Market {
  const farmers = new Map<string, Farmer>();
  for (const f of farmRows) {
    farmers.set(f.id, {
      id: f.id, sales: f.sales, name: f.name, location: f.settlement, regionCode: f.region_code,
      coordinates: pointFromEwkb(f.public_point), products: [], categories: [], description: f.description,
      offers_pickup: f.offers_pickup, offers_delivery: f.offers_delivery, market_note: f.market_note,
    });
  }
  const offers: Listing[] = [];
  for (const l of listingRows) {
    const seller = farmers.get(l.farm_id);
    if (!seller) continue;
    const category = (l.category?.name_bg ?? 'Плодове и зеленчуци') as Exclude<Category, 'Всички'>;
    if (!seller.products.includes(l.title)) seller.products.push(l.title);
    if (!seller.categories.includes(category)) seller.categories.push(category);
    const path = firstPhoto(l.listing_photos);
    const uploaded = !!path && !path.startsWith('fixtures/');
    offers.push({
      seller, name: l.title, id: l.id, photo: photoKey(path), category, unit: l.unit,
      wholesale: l.wholesale, minimum: Number(l.min_quantity), cents: l.price_cents,
      updated: Date.parse(l.confirmed_at), available: l.availability === 'available', delivery: l.offers_delivery,
      photoUrl: uploaded ? photoBase + path : undefined, sample: !uploaded && path.startsWith('fixtures/'),
    });
  }
  // Farms without public listings stay off the map, like inactive fixture producers.
  return { farmers: [...farmers.values()].filter((f) => f.products.length > 0), offers };
}

// Same choice as the fixtures: retail or wholesale rows, and for "all" one row per product,
// preferring retail and falling back to wholesale where a farm sells that product only in bulk.
export function offersFor(market: Market, mode: Mode, sellers?: Farmer[]) {
  const pool = sellers ? market.offers.filter((o) => sellers.includes(o.seller)) : market.offers;
  if (mode === 'retail') return pool.filter((o) => !o.wholesale);
  if (mode === 'wholesale') return pool.filter((o) => o.wholesale);
  const retail = new Set(pool.filter((o) => !o.wholesale).map((o) => o.seller.id + '\u0000' + o.name));
  return pool.filter((o) => !o.wholesale || !retail.has(o.seller.id + '\u0000' + o.name));
}
