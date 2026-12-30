// The catalogue and this session's favourites, shared by the tabs and the screens pushed above them.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Href } from 'expo-router';
import type { Farmer } from '../data/farmers';
import type { Listing, Mode } from './catalogue';
import { useMarket, type MarketData } from './use-market';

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

// Example listings share an id between retail and wholesale, so the link carries the mode too.
export const productHref = (p: Listing): Href => ({ pathname: '/product', params: { id: p.id, mode: p.wholesale ? 'wholesale' : 'retail' } });
export const producerHref = (f: Farmer, mode: Mode = 'all'): Href => ({ pathname: '/producer', params: { id: f.id, mode } });
export function findOffer(market: MarketData, id: string | null | undefined, mode?: string) {
  if (!id) return undefined;
  const modes: Mode[] = mode === 'wholesale' ? ['wholesale', 'retail'] : ['retail', 'wholesale'];
  for (const m of modes) { const found = market.offersFor(m).find((p) => p.id === id); if (found) return found; }
  return undefined;
}
// What the producer screen lists: wholesale only when the buyer came from a wholesale search the farm serves.
export const offersOf = (market: MarketData, f: Farmer, mode?: string) =>
  market.offersFor(f.sales === 'wholesale' ? 'wholesale' : f.sales === 'both' && (mode === 'wholesale' || mode === 'all') ? mode : 'retail', [f]);
export const findProducer = (market: MarketData, saved: Farmer[], id: string) => market.farmers.find((f) => f.id === id) ?? saved.find((f) => f.id === id);
