import type { StyleProp, ViewStyle } from 'react-native';
import type { Farmer } from '../data/farmers';
import type { Listing } from '../lib/catalogue';
import { useMarketplace } from '../lib/market-context';
import { color as c } from '../theme';
import { Heart } from './icons';
import { Pressable } from './touch';

function HeartButton({ on, label, onPress, style }: { on: boolean; label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={(on ? 'Премахни от любими: ' : 'Добави в любими: ') + label}
    onPress={onPress} style={[{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Heart size={22} color={c.green} fill={on ? c.green : 'transparent'}/>
  </Pressable>;
}
export function ProducerHeart({ farmer }: { farmer: Farmer }) {
  const { saved, toggleSaved } = useMarketplace();
  return <HeartButton on={saved.some((f) => f.id === farmer.id)} label={farmer.name} onPress={() => toggleSaved(farmer)}/>;
}
export function ProductHeart({ item, style }: { item: Listing; style?: StyleProp<ViewStyle> }) {
  const { liked, toggleLiked } = useMarketplace();
  return <HeartButton on={liked.some((p) => p.id === item.id)} label={item.name + ', ' + item.seller.name} onPress={() => toggleLiked(item)} style={style}/>;
}
