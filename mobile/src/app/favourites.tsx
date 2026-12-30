import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ProducerHeart } from '../components/hearts';
import { Grid } from '../components/product-grid';
import { Pressable } from '../components/touch';
import { Empty, Page } from '../components/ui';
import { producerHref, useMarketplace } from '../lib/market-context';
import { color as c, font, text } from '../theme';

export default function FavouritesScreen() {
  const { saved, liked } = useMarketplace();
  const [products, setProducts] = useState(!saved.length && liked.length > 0);
  const empty = products ? !liked.length : !saved.length;
  return <Page title="Любими">
    <View style={s.tabs} accessibilityRole="tablist">
      {['Производители', 'Продукти'].map((name, i) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: products === !!i }}
        style={[s.tab, products === !!i && s.on]} onPress={() => setProducts(!!i)}>
        <Text style={products === !!i ? text.link : s.off}>{name}</Text></Pressable>)}
    </View>
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      {empty ? <Empty title={products ? 'Няма запазени продукти' : 'Няма запазени производители'} body="Натисни сърцето, за да ги намираш бързо тук." action="Разгледай пазара" onPress={() => router.dismissTo('/')}/>
        : products ? <Grid items={liked} note={(p) => p.seller.location}/>
        : saved.map((f) => <View key={f.id} style={s.row}>
          <Pressable accessibilityRole="button" style={s.copy} onPress={() => router.push(producerHref(f))}>
            <Text style={text.producer}>{f.name}</Text>
            <Text style={text.secondary}>{f.location}</Text>
            <Text style={[text.body, { color: c.green }]}>{f.products.join(', ')}</Text>
          </Pressable>
          <ProducerHeart farmer={f}/>
        </View>)}
    </ScrollView>
  </Page>;
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: c.border },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  on: { borderColor: c.green },
  off: { ...text.body, fontFamily: font.medium },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.border },
  copy: { flex: 1, minHeight: 48, gap: 2 },
});
