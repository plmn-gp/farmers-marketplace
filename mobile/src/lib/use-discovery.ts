// Search, filters and place, shared by the market and the map.
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { regions } from '../data/regions';
import type { Category } from '../data/farmers';
import { sorted, type Mode, type Sort } from './catalogue';
import { countsByRegion, inScope, sellerOrder, type Scope } from './discovery';
import { useMarketplace } from './market-context';
import { filterFarmers } from './search';

export const modeNames: Record<Mode, string> = { retail: 'На дребно', wholesale: 'На едро', all: 'Всички' };
const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]));

export function useDiscovery() {
  const { market } = useMarketplace();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('Всички');
  const [mode, setMode] = useState<Mode>('retail');
  const [available, setAvailable] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [scope, setScope] = useState<Scope>({ kind: 'country' });
  const [chosenSort, setSort] = useState<Sort>('default');
  const term = useDeferredValue(query);

  const offers = useMemo(() => market.offersFor(mode).filter((p) =>
    (!available || p.available) && (!delivery || p.delivery) &&
    filterFarmers([{ ...p.seller, products: [p.name], categories: [p.category] }], term, category, null, mode, regionNames).length > 0,
  ), [market, available, delivery, mode, term, category]);
  const matches = useMemo(() => Array.from(new Set(offers.map((p) => p.seller))), [offers]);
  const counts = useMemo(() => countsByRegion(matches), [matches]);
  const sellers = useMemo(() => sellerOrder(inScope(matches, scope), offers, scope), [matches, offers, scope]);

  // Relevance means something only for a search, and distance only around a place.
  const sort: Sort = chosenSort === 'nearest' ? (scope.kind === 'near' ? 'nearest' : 'newest')
    : chosenSort === 'default' && !term.trim() ? 'newest' : chosenSort;
  const items = useMemo(() => sorted(sellers.flatMap((f) => offers.filter((p) => p.seller === f)), sort, term), [sellers, offers, sort, term]);

  const choose = useCallback((next: Scope) => {
    if (next.kind === 'near') setSort('nearest');
    setScope(next);
  }, []);
  const resetFilters = useCallback(() => { setAvailable(false); setDelivery(false); setMode('retail'); }, []);
  const clear = useCallback(() => { resetFilters(); setCategory('Всички'); setQuery(''); setSort('default'); }, [resetFilters]);
  // Filters other than the category, which is always visible in its own row.
  const filterNames = [mode !== 'retail' ? modeNames[mode] : '', available ? 'Само налични' : '', delivery ? 'С доставка' : ''].filter(Boolean);
  const searching = !!query.trim() || category !== 'Всички' || filterNames.length > 0;
  return { query, setQuery, category, setCategory, mode, setMode, available, setAvailable, delivery, setDelivery,
    scope, choose, sort, setSort, offers, counts, sellers, items, filterNames, resetFilters, clear, searching };
}
export type Discovery = ReturnType<typeof useDiscovery>;
