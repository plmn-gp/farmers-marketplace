export const categories = ['Всички', 'Плодове и зеленчуци', 'Млечни продукти', 'Мед', 'Яйца и месо'] as const;
export type Category = typeof categories[number];
export type Farmer = {
  id: string;
  active?: boolean;
  sales?: 'retail' | 'wholesale' | 'both';
  name: string;
  location: string;
  regionCode: string;
  coordinates: [number, number]; // longitude, latitude
  products: string[];
  categories: Exclude<Category, 'Всички'>[];
  description: string;
  // How the farm hands over its produce, as stored; fulfilmentsFor() reads these.
  offers_pickup?: boolean;
  offers_delivery?: boolean;
  market_note?: string | null;
};
// Fictional listings, approximate town locations, not real businesses or contact details.
export const farmers: Farmer[] = [
  { id: '1', sales: 'both', name: 'Ферма Златна нива', location: 'Велико Търново', regionCode: 'BG-04', coordinates: [25.6172, 43.0757], products: ['Домати', 'Краставици', 'Чушки'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител на сезонни зеленчуци.' },
  { id: '2', name: 'Пчелин Слънчева долина', location: 'Горна Оряховица', regionCode: 'BG-04', coordinates: [25.7012, 43.1279], products: ['Липов мед', 'Букет мед'], categories: ['Мед'], description: 'Примерен местен производител на мед.' },
  { id: '3', name: 'Балканска ферма', location: 'Габрово', regionCode: 'BG-07', coordinates: [25.3342, 42.8742], products: ['Кисело мляко', 'Сирене'], categories: ['Млечни продукти'], description: 'Примерна ферма за млечни продукти.' },
  { id: '4', sales: 'both', name: 'Градина Тракия', location: 'Пловдив', regionCode: 'BG-16', coordinates: [24.7453, 42.1354], products: ['Праскови', 'Домати'], categories: ['Плодове и зеленчуци'], description: 'Примерна градина със сезонни плодове и зеленчуци.' },
  { id: '5', name: 'Ферма Добруджа', location: 'Добрич', regionCode: 'BG-08', coordinates: [27.8277, 43.5726], products: ['Яйца', 'Пилешко месо'], categories: ['Яйца и месо'], description: 'Примерна ферма с животински продукти.' },
  { id: '6', name: 'Родопски вкус', location: 'Смолян', regionCode: 'BG-21', coordinates: [24.7118, 41.5771], products: ['Кашкавал', 'Сирене', 'Мед'], categories: ['Млечни продукти', 'Мед'], description: 'Примерен производител в Родопите.' },
  { id: '7', sales: 'wholesale', name: 'Дунавска градина', location: 'Русе', regionCode: 'BG-18', coordinates: [25.9657, 43.8356], products: ['Ябълки', 'Круши'], categories: ['Плодове и зеленчуци'], description: 'Примерна овощна градина.' },
  { id: '8', name: 'Морска ферма', location: 'Варна', regionCode: 'BG-03', coordinates: [27.9147, 43.2141], products: ['Яйца', 'Кисело мляко'], categories: ['Яйца и месо', 'Млечни продукти'], description: 'Примерна ферма за животински продукти.' },
  { id: '9', sales: 'both', name: 'Южна градина', location: 'Сандански', regionCode: 'BG-01', coordinates: [23.28, 41.57], products: ['Смокини', 'Грозде'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Сандански.' },
  { id: '10', sales: 'retail', name: 'Пчелин Странджа', location: 'Айтос', regionCode: 'BG-02', coordinates: [27.25, 42.7], products: ['Акациев мед'], categories: ['Мед'], description: 'Примерен производител от Айтос.' },
  { id: '11', sales: 'retail', name: 'Дунавски бряг', location: 'Видин', regionCode: 'BG-05', coordinates: [22.87, 43.99], products: ['Чушки', 'Патладжани'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Видин.' },
  { id: '12', sales: 'both', name: 'Мандра Врачански Балкан', location: 'Враца', regionCode: 'BG-06', coordinates: [23.55, 43.21], products: ['Кашкавал', 'Сирене'], categories: ['Млечни продукти'], description: 'Примерен производител от Враца.' },
  { id: '13', sales: 'retail', name: 'Арденски пчелин', location: 'Кърджали', regionCode: 'BG-09', coordinates: [25.37, 41.64], products: ['Билков мед'], categories: ['Мед'], description: 'Примерен производител от Кърджали.' },
  { id: '14', sales: 'retail', name: 'Черешова долина', location: 'Кюстендил', regionCode: 'BG-10', coordinates: [22.69, 42.28], products: ['Череши', 'Ябълки'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Кюстендил.' },
  { id: '15', sales: 'both', name: 'Троянска градина', location: 'Троян', regionCode: 'BG-11', coordinates: [24.71, 42.89], products: ['Сини сливи', 'Круши'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Троян.' },
  { id: '16', sales: 'wholesale', name: 'Ферма Огоста', location: 'Монтана', regionCode: 'BG-12', coordinates: [23.23, 43.41], products: ['Яйца'], categories: ['Яйца и месо'], description: 'Примерен производител от Монтана.' },
  { id: '17', sales: 'retail', name: 'Градина Марица', location: 'Пазарджик', regionCode: 'BG-13', coordinates: [24.33, 42.19], products: ['Домати', 'Тиквички'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Пазарджик.' },
  { id: '18', sales: 'both', name: 'Мандра Радомир', location: 'Радомир', regionCode: 'BG-14', coordinates: [22.96, 42.54], products: ['Извара', 'Кисело мляко'], categories: ['Млечни продукти'], description: 'Примерен производител от Радомир.' },
  { id: '19', sales: 'retail', name: 'Край лозята', location: 'Плевен', regionCode: 'BG-15', coordinates: [24.62, 43.41], products: ['Грозде', 'Праскови'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Плевен.' },
  { id: '20', sales: 'retail', name: 'Лудогорска ферма', location: 'Разград', regionCode: 'BG-17', coordinates: [26.52, 43.53], products: ['Козе сирене'], categories: ['Млечни продукти'], description: 'Примерен производител от Разград.' },
  { id: '21', sales: 'both', name: 'Край Янтра', location: 'Бяла', regionCode: 'BG-18', coordinates: [25.74, 43.46], products: ['Яйца'], categories: ['Яйца и месо'], description: 'Примерен производител от Бяла.' },
  { id: '22', sales: 'retail', name: 'Кайсиева градина', location: 'Силистра', regionCode: 'BG-19', coordinates: [27.27, 44.11], products: ['Кайсии', 'Круши'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Силистра.' },
  { id: '23', sales: 'retail', name: 'Сини камъни', location: 'Сливен', regionCode: 'BG-20', coordinates: [26.32, 42.68], products: ['Праскови', 'Сливи'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Сливен.' },
  { id: '24', sales: 'wholesale', name: 'Пчелин Люлин', location: 'Банкя', regionCode: 'BG-22', coordinates: [23.15, 42.71], products: ['Липов мед'], categories: ['Мед'], description: 'Примерен производител от Банкя.' },
  { id: '25', sales: 'retail', name: 'Рилско поле', location: 'Самоков', regionCode: 'BG-23', coordinates: [23.55, 42.34], products: ['Картофи', 'Моркови'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Самоков.' },
  { id: '26', sales: 'retail', name: 'Ферма Тунджа', location: 'Казанлък', regionCode: 'BG-24', coordinates: [25.4, 42.62], products: ['Сирене', 'Масло'], categories: ['Млечни продукти'], description: 'Примерен производител от Казанлък.' },
  { id: '27', sales: 'both', name: 'Момина чешма', location: 'Търговище', regionCode: 'BG-25', coordinates: [26.57, 43.25], products: ['Яйца'], categories: ['Яйца и месо'], description: 'Примерен производител от Търговище.' },
  { id: '28', sales: 'retail', name: 'Сакарски пчелин', location: 'Харманли', regionCode: 'BG-26', coordinates: [25.9, 41.93], products: ['Билков мед'], categories: ['Мед'], description: 'Примерен производител от Харманли.' },
  { id: '29', sales: 'retail', name: 'Ферма Плато', location: 'Шумен', regionCode: 'BG-27', coordinates: [26.93, 43.27], products: ['Кисело мляко'], categories: ['Млечни продукти'], description: 'Примерен производител от Шумен.' },
  { id: '30', sales: 'both', name: 'Тракийски бостан', location: 'Ямбол', regionCode: 'BG-28', coordinates: [26.51, 42.48], products: ['Дини', 'Пъпеши'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Ямбол.' },
  { id: '31', sales: 'retail', name: 'Подбалкански пчелин', location: 'Карлово', regionCode: 'BG-16', coordinates: [24.8, 42.64], products: ['Планински мед'], categories: ['Мед'], description: 'Примерен производител от Карлово.' },
  { id: '32', sales: 'wholesale', name: 'Зелена ливада', location: 'Карнобат', regionCode: 'BG-02', coordinates: [26.98, 42.65], products: ['Яйца'], categories: ['Яйца и месо'], description: 'Примерен производител от Карнобат.' },
  { id: '33', sales: 'both', name: 'Градина Провадия', location: 'Провадия', regionCode: 'BG-03', coordinates: [27.44, 43.18], products: ['Краставици', 'Чушки'], categories: ['Плодове и зеленчуци'], description: 'Примерен производител от Провадия.' },
  { id: '34', sales: 'retail', name: 'Дряновски пчелин', location: 'Дряново', regionCode: 'BG-07', coordinates: [25.48, 42.98], products: ['Билков мед'], categories: ['Мед'], description: 'Примерен производител от Дряново.' },
  { id: '35', sales: 'retail', name: 'Ферма Витиня', location: 'Ботевград', regionCode: 'BG-23', coordinates: [23.79, 42.91], products: ['Яйца'], categories: ['Яйца и месо'], description: 'Примерен производител от Ботевград.' },
];