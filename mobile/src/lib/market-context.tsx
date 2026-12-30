// The catalogue and this session's favourites, shared by the tabs and the screens pushed above them.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Href } from 'expo-router';
import type { Farmer } from '../data/farmers';
import { filterParams, noFilters, type Filters, type Listing } from './catalogue';
import { useMarket } from './use-market';

type Value = ReturnType<typeof useMarket> & {
  examples: boolean;
  saved: Farmer[]; toggleSaved: (farmer: Farmer) => void;
  liked: Listing[]; toggleLiked: (listing: Listing) => void;
};
const Context = createContext<Value | null>(null);
const toggle = <T extends { id: string }>(all: T[], item: T) => (all.some((x) => x.id === item.id) ? all.filter((x) => x.id !== item.id) : [...all, item]);

export function MarketProvider({ children }: { children: ReactNode }) {
  const { market, source, retry } = useMarket();
  const [saved, setSaved] = useState<Farmer[]>([]);
  const [liked, setLiked] = useState<Listing[]>([]);
  const value = useMemo(() => ({
    market, source, retry, examples: source === 'fixtures',
    saved, toggleSaved: (farmer: Farmer) => setSaved((all) => toggle(all, farmer)),
    liked, toggleLiked: (listing: Listing) => setLiked((all) => toggle(all, listing)),
  }), [market, source, retry, saved, liked]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useMarketplace() {
  const value = useContext(Context);
  if (!value) throw new Error('MarketProvider is missing');
  return value;
}

// "from" carries the filters of the screen the buyer is on, so the producer's screen can match it.
export const productHref = (p: Listing, from: Filters = noFilters): Href => ({ pathname: '/product', params: { ...filterParams(from), id: p.id } });
export const producerHref = (f: Farmer, from: Filters = noFilters): Href => ({ pathname: '/producer', params: { ...filterParams(from), id: f.id } });
