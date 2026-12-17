import type { Category, Farmer } from '../data/farmers';

export function filterFarmers(
  farmers: Farmer[],
  query: string,
  category: Category,
  regionCode: string | null,
  mode: 'all' | 'retail' | 'wholesale' = 'all',
  regionNames: Readonly<Record<string, string>> = {},
) {
  const tokens = query.trim().toLocaleLowerCase('bg').split(/\s+/).filter(Boolean);
  return farmers.filter((farmer) => {
    if (farmer.active === false) return false;
    const sales = farmer.sales ?? 'retail';
    if (mode !== 'all' && sales !== 'both' && sales !== mode) return false;
    if (regionCode && farmer.regionCode !== regionCode) return false;
    if (category !== 'Всички' && !farmer.categories.includes(category)) return false;
    const haystack = [farmer.name, farmer.location, regionNames[farmer.regionCode], ...farmer.products, ...farmer.categories].join(' ').toLocaleLowerCase('bg');
    return tokens.every((token) => haystack.includes(token));
  });
}
