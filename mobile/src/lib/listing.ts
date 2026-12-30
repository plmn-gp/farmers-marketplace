// Listing form helpers. Pure functions, so they are easy to test.

export const categoryNames = ['Плодове и зеленчуци', 'Млечни продукти', 'Мед', 'Яйца и месо'] as const;
export const unitChoices = ['кг', 'бр.', 'л', 'буркан', 'връзка', '500 г'];
export const MAX_PHOTOS = 4;
export type Availability = 'available' | 'sold_out' | 'seasonal' | 'paused';
export const availabilityNames: Record<Availability, string> = {
  available: 'В наличност', sold_out: 'Изчерпано', seasonal: 'Сезонно', paused: 'На пауза',
};

export type ListingForm = {
  title: string; category: string; description: string;
  price: string; unit: string; minimum: string; wholesale: boolean;
  availability: Availability; delivery: boolean;
};

export const emptyListing: ListingForm = {
  title: '', category: categoryNames[0], description: '', price: '', unit: 'кг', minimum: '1',
  wholesale: false, availability: 'available', delivery: false,
};

// "2,50", "2.5" or "2 €" → 250 cents; null when it is not a sensible price.
export function priceCents(text: string): number | null {
  const clean = text.replace(/€|евро|eur|\s/gi, '').replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(clean)) return null;
  const cents = Math.round(Number(clean) * 100);
  return cents > 0 ? cents : null;
}

export const quantityValue = (text: string) => Number(text.replace(',', '.'));

// The steps are 0 (what), 1 (price), 2 (availability and review). Returns the first problem in that step.
export function listingProblem(f: ListingForm, step: number): string | null {
  if (step >= 0) {
    if (f.title.trim().length < 2) return 'Напиши какво продаваш, напр. Домати.';
    if (f.title.trim().length > 80) return 'Името е до 80 знака.';
    if (f.description.length > 2000) return 'Описанието е до 2000 знака.';
  }
  if (step >= 1) {
    if (priceCents(f.price) === null) return 'Въведи цена в евро, напр. 2,50.';
    if (!f.unit.trim() || f.unit.trim().length > 20) return 'Избери мярка.';
    const min = quantityValue(f.minimum);
    if (!(min > 0) || min > 100000) return 'Минималното количество трябва да е по-голямо от 0.';
  }
  return null;
}

// Storage path inside the listing-photos bucket: "<farm>/<listing>/<n>-<stamp>.<ext>".
export function photoPath(farmId: string, listingId: string, index: number, mime: string, stamp = Date.now()) {
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return `${farmId}/${listingId}/${index}-${stamp}.${ext}`;
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64Bytes(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^,]*,/, '').replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0, value = 0, at = 0;
  for (const ch of clean) {
    value = (value << 6) | alphabet.indexOf(ch);
    bits += 6;
    if (bits >= 8) { bits -= 8; bytes[at++] = (value >> bits) & 0xff; }
  }
  return bytes.subarray(0, at);
}

// The market is built on photos, so a new listing needs one. Older listings without a photo can still be edited.
export const photoProblem = (photos: number, isNew: boolean): string | null =>
  (isNew && photos === 0 ? 'Добави поне една снимка на продукта.' : null);

// Buyers see a listing for 30 days after it was last confirmed.
export const VISIBLE_DAYS = 30;
export const daysSince = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / 86400000));
export function listingsText(rows: { availability: string; confirmed_at: string }[], now: number): string {
  if (!rows.length) return 'Още нямаш обяви';
  const stale = rows.filter((r) => daysSince(r.confirmed_at, now) >= VISIBLE_DAYS).length;
  const active = rows.filter((r) => daysSince(r.confirmed_at, now) < VISIBLE_DAYS && r.availability !== 'paused').length;
  return `${active} ${active === 1 ? 'активна' : 'активни'}${stale ? `, ${stale} за потвърждаване` : ''}`;
}
