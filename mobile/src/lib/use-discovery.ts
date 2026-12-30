// The search, filters and place shared by the market and the map. What they match is decided in catalogue.ts.
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { browse, startFilters, type Filters, type Mode, type Sort } from './catalogue';
import type { Scope } from './discovery';
import { useMarketplace } from './market-context';

export const modeNames: Record<Mode, string> = { retail: 'На дребно', wholesale: 'На едро', all: 'Всички' };

export function useDiscovery() {
  const { market } = useMarketplace();
  const [filters, setFilters] = useState<Filters>(startFilters);
  const [scope, setScope] = useState<Scope>({ kind: 'country' });
  const [chosenSort, setSort] = useState<Sort>('default');
  // Typing stays quick while the results catch up.
  const applied = useDeferredValue(filters);
  const found = useMemo(() => browse(market, applied, scope, chosenSort), [market, applied, scope, chosenSort]);

  const change = useCallback((patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const choose = useCallback((next: Scope) => {
    if (next.kind === 'near') setSort('nearest');
    setScope(next);
  }, []);
  const resetFilters = useCallback(() => setFilters((f) => ({ ...startFilters, query: f.query, category: f.category })), []);
  const clear = useCallback(() => { setFilters(startFilters); setSort('default'); }, []);
  // Filters other than the category, which is always visible in its own row.
  const filterNames = [filters.mode !== 'retail' ? modeNames[filters.mode] : '', filters.available ? 'Само налични' : '',
    filters.delivery ? 'С доставка' : ''].filter(Boolean);
  const searching = !!filters.query.trim() || filters.category !== 'Всички' || filterNames.length > 0;
  return { ...found, filters, applied, change, scope, choose, setSort, filterNames, resetFilters, clear, searching };
}
export type Discovery = ReturnType<typeof useDiscovery>;
