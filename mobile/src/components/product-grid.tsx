// Two columns of square photos with a price tag: search results, a producer's products and favourites.
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { saleText, type Filters, type Listing, type Sort } from '../lib/catalogue';
import { distance, type Scope } from '../lib/discovery';
import { productHref } from '../lib/market-context';
import { color as c, text } from '../theme';
import { ChevronDown } from './icons';
import { PriceTag, ProductPhoto } from './photo';
import { Pressable } from './touch';

export const kilometres = (scope: Scope, p: { coordinates: [number, number] }) => (scope.kind === 'near'
  ? distance(scope.center, p.coordinates).toLocaleString('bg', { maximumFractionDigits: 1 }) + ' км' : '');

export function ProductCard({ item: p, note, width, from }: { item: Listing; note?: string; width?: number; from?: Filters }) {
  return <Pressable accessibilityRole="button" style={width ? { width } : s.half} onPress={() => router.push(productHref(p, from))}>
    <View><ProductPhoto item={p} style={s.photo}/><PriceTag item={p}/></View>
    <Text style={s.name}>{p.name}</Text>
    {!!note && <Text style={text.caption}>{note}</Text>}
    <Text style={text.caption}>{saleText(p)}</Text>
    {!p.available && <Text style={[text.caption, { color: c.danger }]}>Изчерпано</Text>}
  </Pressable>;
}

const sortNames: Record<Sort, string> = { default: 'По съответствие', newest: 'Най-нови', nearest: 'Най-близки', price: 'Цена по мерна единица' };

export function Results({ items, from, scope, searched, sort, select }:
  { items: Listing[]; from: Filters; scope: Scope; searched: boolean; sort: Sort; select: (s: Sort) => void }) {
  const [open, setOpen] = useState(false);
  const options = (Object.keys(sortNames) as Sort[]).filter((k) => k !== 'default' || searched);
  return <FlatList data={items} numColumns={2} keyExtractor={(p) => p.id} keyboardShouldPersistTaps="handled"
    columnWrapperStyle={s.row} contentContainerStyle={{ paddingBottom: 24 }}
    ListHeaderComponent={<View style={s.head}>
      <View style={s.headRow}>
        <Text style={text.strong} accessibilityLiveRegion="polite">{items.length} {items.length === 1 ? 'обява' : 'обяви'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={'Подреждане: ' + sortNames[sort]} accessibilityState={{ expanded: open }} style={s.sort} onPress={() => setOpen(!open)}>
          <Text style={[text.link, { flexShrink: 1 }]}>{sortNames[sort]}</Text><ChevronDown size={18} color={c.green}/></Pressable>
      </View>
      {open && options.map((key) => <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: key === sort }} style={[s.option, key === sort && { backgroundColor: c.sage }]}
        onPress={() => { setOpen(false); select(key); }}>
        <Text style={text.body}>{sortNames[key]}{key === 'nearest' && scope.kind !== 'near' ? ', избери място' : ''}</Text></Pressable>)}
    </View>}
    renderItem={({ item: p }) => <ProductCard item={p} from={from} note={[p.seller.location, kilometres(scope, p.seller)].filter(Boolean).join(', ')}/>}/>;
}

export const Grid = ({ items, note, from }: { items: Listing[]; note: (p: Listing) => string; from?: Filters }) =>
  <View style={s.grid}>{items.map((p) => <ProductCard key={p.id} item={p} from={from} note={note(p)}/>)}</View>;

const s = StyleSheet.create({
  half: { width: '48.4%' },
  photo: { width: '100%', aspectRatio: 1 },
  name: { ...text.strong, marginTop: 8 },
  row: { justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16, padding: 16 },
  head: { paddingHorizontal: 16 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52 },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, flexShrink: 1 },
  option: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, borderBottomWidth: 1, borderColor: c.border },
});
