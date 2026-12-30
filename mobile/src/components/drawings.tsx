// The drawn category icons and the crate for empty screens. PNGs on every platform,
// for the same reason as icons.native.tsx: older development builds have no SVG view.
import { Image } from 'react-native';
import type { Category } from '../data/farmers';

const crate = require('../../assets/drawings/crate.png');
const crateLarge = require('../../assets/drawings/crate-large.png');
const byCategory: Record<Category, number> = {
  'Всички': crate,
  'Плодове и зеленчуци': require('../../assets/drawings/tom.png'),
  'Млечни продукти': require('../../assets/drawings/milk.png'),
  'Мед': require('../../assets/drawings/honey.png'),
  'Яйца и месо': require('../../assets/drawings/egg.png'),
};

export function CategoryDrawing({ category, size = 36 }: { category: Category; size?: number }) {
  return <Image accessible={false} source={byCategory[category]} resizeMode="contain" style={{ width: size, height: size }}/>;
}
export function Crate({ size = 120 }: { size?: number }) {
  return <Image accessible={false} source={crateLarge} resizeMode="contain" style={{ width: size, height: size }}/>;
}

// Shorter names for the narrow category row; screen readers still hear the full one.
export const shortCategory = (category: Category) => (category === 'Млечни продукти' ? 'Млечни' : category);
