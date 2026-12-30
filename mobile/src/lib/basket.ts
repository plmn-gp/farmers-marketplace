// The basket: products a buyer has gathered but not yet sent. Kept for this session only.
import { useSyncExternalStore } from 'react';
import type { Listing } from './catalogue';

export type BasketEntry = { listing: Listing; quantity: number };

let entries: BasketEntry[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const basket = {
  add(listing: Listing, quantity: number) {
    const found = entries.find((e) => e.listing.id === listing.id);
    entries = found
      ? entries.map((e) => (e === found ? { ...e, quantity: e.quantity + quantity } : e))
      : [...entries, { listing, quantity }];
    emit();
  },
  setQuantity(listingId: string, quantity: number) {
    entries = entries.map((e) => (e.listing.id === listingId ? { ...e, quantity } : e));
    emit();
  },
  remove(listingIds: string[]) {
    entries = entries.filter((e) => !listingIds.includes(e.listing.id));
    emit();
  },
};

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useBasket = () => useSyncExternalStore(subscribe, () => entries, () => entries);

// Only real listings from the database can be requested: not the bundled or seeded examples.
export const canRequest = (listing: Listing) => !listing.sample && /^[0-9a-f-]{36}$/i.test(listing.id);

// The words and total on the orange bar. Counts different products, not kilograms.
export function basketSummary(lines: { listing: { cents: number }; quantity: number }[]) {
  const n = lines.length;
  return {
    label: `Кошница, ${n} ${n === 1 ? 'продукт' : 'продукта'}`,
    cents: Math.round(lines.reduce((sum, l) => sum + l.listing.cents * l.quantity, 0)),
  };
}
