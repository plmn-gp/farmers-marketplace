// Listings of the fictional farms: shown when Supabase is not configured, and written to supabase/seed.sql.
import type { Listing } from '../lib/catalogue';
import { farmers, type Category, type Farmer } from './farmers.ts';

type Spec = [photo: string, cents: number, unit?: string, category?: Exclude<Category, 'Всички'>];
const specs: Record<string, Spec> = {
  Домати: ['Tomato', 250], Краставици: ['Cucumber', 180], Чушки: ['Bell_pepper', 240],
  Праскови: ['Peach', 320], Ябълки: ['Apple', 150], Круши: ['Pear', 230], Смокини: ['Common_fig', 490],
  Грозде: ['Grape', 290], Патладжани: ['Eggplant', 210], Череши: ['Cherry', 540],
  'Сини сливи': ['Plum', 180], Сливи: ['Plum', 210], Тиквички: ['Zucchini', 190],
  Кайсии: ['Apricot', 310], Картофи: ['Potato', 120], Моркови: ['Carrot', 140],
  Дини: ['Watermelon', 90], Пъпеши: ['Cantaloupe', 130],
  Яйца: ['Egg_as_food', 35, 'бр.', 'Яйца и месо'], 'Пилешко месо': ['Chicken_as_food', 630, 'кг', 'Яйца и месо'],
  'Кисело мляко': ['Yogurt', 140, '400 г', 'Млечни продукти'], Сирене: ['Feta', 890, 'кг', 'Млечни продукти'],
  Кашкавал: ['Kashkaval', 1280, 'кг', 'Млечни продукти'], Извара: ['Cottage_cheese', 490, 'кг', 'Млечни продукти'],
  'Козе сирене': ['Goat_cheese', 1190, 'кг', 'Млечни продукти'], Масло: ['Butter', 380, '250 г', 'Млечни продукти'],
};
const seedOf = (f: Farmer, name: string) => Number(f.id) * 7 + name.length;
export const delivers = (f: Farmer, name: string) => seedOf(f, name) % 2 === 0;

// Stable terms for fictional sellers, as integer euro cents. A farm that sells both ways gets two listings per product.
export function exampleListings(sellers: Farmer[]): Listing[] {
  return sellers.flatMap((seller) => {
    const sales = seller.sales ?? 'retail';
    const ways = sales === 'both' ? [false, true] : [sales === 'wholesale'];
    return ways.flatMap((wholesale) => seller.products.map((name): Listing => {
      const [photo, base, unit = 'кг', category = 'Плодове и зеленчуци'] = /мед/i.test(name) ? (['Honey', 650, '500 г', 'Мед'] as Spec) : specs[name];
      const seed = seedOf(seller, name);
      return {
        id: `${seller.id}-${name}${wholesale ? '-едро' : ''}`, seller, name, photo, category, unit, wholesale,
        minimum: wholesale ? (unit === 'бр.' ? 90 : 10) : 1,
        cents: Math.round(base * (1 + (seed % 5) / 20) * (wholesale ? 0.8 : 1)),
        updated: Date.UTC(2026, 11, 17 - (seed % 14)), available: seed % 17 !== 0, sample: true,
      };
    }));
  });
}

export const exampleFarmers: Farmer[] = farmers.map((f) => ({ ...f, offers_delivery: f.products.some((name) => delivers(f, name)) }));
