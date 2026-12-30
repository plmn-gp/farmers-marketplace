// Every product photo goes through here, so a listing without one never borrows another product's picture.
import { useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Listing } from '../lib/catalogue';
import { price } from '../lib/catalogue';
import { color as c, font, text } from '../theme';

const photos: Record<string, number> = {
  Apple: require('../../assets/products/Apple.jpg'),
  Apricot: require('../../assets/products/Apricot.jpg'),
  Bell_pepper: require('../../assets/products/Bell_pepper.jpg'),
  Butter: require('../../assets/products/Butter.jpg'),
  Cantaloupe: require('../../assets/products/Cantaloupe.jpg'),
  Carrot: require('../../assets/products/Carrot.jpg'),
  Cherry: require('../../assets/products/Cherry.jpg'),
  Chicken_as_food: require('../../assets/products/Chicken_as_food.jpg'),
  Common_fig: require('../../assets/products/Common_fig.jpg'),
  Cottage_cheese: require('../../assets/products/Cottage_cheese.jpg'),
  Cucumber: require('../../assets/products/Cucumber.jpg'),
  Egg_as_food: require('../../assets/products/Egg_as_food.jpg'),
  Eggplant: require('../../assets/products/Eggplant.jpg'),
  Feta: require('../../assets/products/Feta.jpg'),
  Goat_cheese: require('../../assets/products/Goat_cheese.jpg'),
  Grape: require('../../assets/products/Grape.jpg'),
  Honey: require('../../assets/products/Honey.jpg'),
  Kashkaval: require('../../assets/products/Kashkaval.jpg'),
  Peach: require('../../assets/products/Peach.jpg'),
  Pear: require('../../assets/products/Pear.jpg'),
  Plum: require('../../assets/products/Plum.jpg'),
  Potato: require('../../assets/products/Potato.jpg'),
  Tomato: require('../../assets/products/Tomato.jpg'),
  Watermelon: require('../../assets/products/Watermelon.jpg'),
  Yogurt: require('../../assets/products/Yogurt.jpg'),
  Zucchini: require('../../assets/products/Zucchini.jpg'),
};

export type PhotoSource = Pick<Listing, 'photo' | 'photoUrl'>;

export function ProductPhoto({ item, style }: { item?: PhotoSource; style?: StyleProp<ViewStyle> }) {
  const [failed, setFailed] = useState<string>();
  const uri = item?.photoUrl;
  const source = uri ? (uri === failed ? undefined : { uri }) : photos[item?.photo ?? ''];
  return <View style={[s.frame, style]}>
    {source
      ? <Image accessible={false} source={source} style={s.fill} resizeMode="cover" onError={() => setFailed(uri)}/>
      : <Text style={s.none}>Няма снимка</Text>}
  </View>;
}

export function PriceTag({ item, large }: { item: Listing; large?: boolean }) {
  const [amount, unit] = price(item).split('/');
  return <View style={[s.tag, large && s.tagLarge]}>
    <Text style={[s.amount, large && s.amountLarge]}>{amount}<Text style={[s.unit, large && s.unitLarge]}>{large ? '/' : ' /'}{unit}</Text></Text>
  </View>;
}

const s = StyleSheet.create({
  frame: { overflow: 'hidden', borderRadius: 8, backgroundColor: '#F1EFE7', alignItems: 'center', justifyContent: 'center' },
  fill: { width: '100%', height: '100%' },
  none: { ...text.caption, fontSize: 13, textAlign: 'center', padding: 4 },
  tag: { position: 'absolute', left: 0, bottom: 14, maxWidth: '100%', backgroundColor: c.white, borderTopRightRadius: 6, borderBottomRightRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  tagLarge: { bottom: 22, paddingVertical: 7 },
  amount: { fontFamily: font.title, fontSize: 17, color: c.ink },
  amountLarge: { fontSize: 30, letterSpacing: -0.5 },
  unit: { fontFamily: font.regular, fontSize: 13, color: c.ink },
  unitLarge: { fontSize: 22 },
});
