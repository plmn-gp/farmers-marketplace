export const categories = ['Всички', 'Плодове и зеленчуци', 'Млечни продукти', 'Мед', 'Яйца и месо'] as const;
export type Category = typeof categories[number];
export type Farmer = {
  id: string;
  name: string;
  location: string;
  regionCode: string;
  coordinates: [number, number]; // longitude, latitude
  products: string[];
  categories: Exclude<Category, 'Всички'>[];
  description: string;
};
// Fictional listings, approximate town locations, not real businesses or contact details.
export const farmers: Farmer[] = [
  { id: '1', name: 'Ферма Златна нива', location: 'Велико Търново', regionCode: 'BG-04', coordinates: [25.6172, 43.0757], products: ['Домати', 'Краставици', 'Чушки'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител на сезонни зеленчуци.' },
  { id: '2', name: 'Пчелин Слънчева долина', location: 'Горна Оряховица', regionCode: 'BG-04', coordinates: [25.7012, 43.1279], products: ['Липов мед', 'Букет мед'], categories: ['Мед'], description: 'Примерен местен производител на мед.' },
  { id: '3', name: 'Балканска ферма', location: 'Габрово', regionCode: 'BG-07', coordinates: [25.3342, 42.8742], products: ['Кисело мляко', 'Сирене'], categories: ['Млечни продукти'], description: 'Примерна ферма за млечни продукти.' },
  { id: '4', name: 'Градина Тракия', location: 'Пловдив', regionCode: 'BG-16', coordinates: [24.7453, 42.1354], products: ['Праскови', 'Домати'], categories: ['Плодове и зеленчуци'], description: 'Примерна градина със сезонни плодове и зеленчуци.' },
  { id: '5', name: 'Ферма Добруджа', location: 'Добрич', regionCode: 'BG-08', coordinates: [27.8277, 43.5726], products: ['Яйца', 'Пилешко месо'], categories: ['Яйца и месо'], description: 'Примерна ферма с животински продукти.' },
  { id: '6', name: 'Родопски вкус', location: 'Смолян', regionCode: 'BG-21', coordinates: [24.7118, 41.5771], products: ['Кашкавал', 'Сирене', 'Мед'], categories: ['Млечни продукти', 'Мед'], description: 'Примерен производител в Родопите.' },
  { id: '7', name: 'Дунавска градина', location: 'Русе', regionCode: 'BG-18', coordinates: [25.9657, 43.8356], products: ['Ябълки', 'Круши'], categories: ['Плодове и зеленчуци'], description: 'Примерна овощна градина.' },
  { id: '8', name: 'Морска ферма', location: 'Варна', regionCode: 'BG-03', coordinates: [27.9147, 43.2141], products: ['Яйца', 'Кисело мляко'], categories: ['Яйца и месо', 'Млечни продукти'], description: 'Примерна ферма за животински продукти.' },
];
