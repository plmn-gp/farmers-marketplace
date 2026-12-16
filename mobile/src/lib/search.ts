import type { Category, Farmer } from '../data/farmers';

export function filterFarmers(farmers: Farmer[], query: string, category: Category, regionCode: string | null) {
  const tokens = query.trim().toLocaleLowerCase('bg').split(/\s+/).filter(Boolean);
  return farmers.filter((farmer) => {
    if (regionCode && farmer.regionCode !== regionCode) return false;
    if (category !== 'Всички' && !farmer.categories.includes(category)) return false;
    const haystack = [farmer.name, farmer.location, ...farmer.products, ...farmer.categories].join(' ').toLocaleLowerCase('bg');
    return tokens.every((token) => haystack.includes(token));
  });
}
