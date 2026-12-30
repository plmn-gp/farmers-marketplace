// Пазар: producers with their products, or a grid of products once there is a search, a category or a filter.
import { memo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { categories, type Farmer } from '../data/farmers';
import type { Filters, Listing } from '../lib/catalogue';
import { latestBySeller, updatedText } from '../lib/discovery';
import { producerHref, useMarketplace } from '../lib/market-context';
import type { Discovery } from '../lib/use-discovery';
import { color as c, font, text } from '../theme';
import { CategoryDrawing, shortCategory } from './drawings';
import { SearchBox } from './filters';
import { ProducerHeart } from './hearts';
import { ChevronDown, Heart, X } from './icons';
import { scopeName } from './map-shared';
import { kilometres, ProductCard, Results } from './product-grid';
import { Pressable } from './touch';
import { Band, Button, Empty, IconButton } from './ui';

export function MarketTab({ d, openFilters, openPlaces }: { d: Discovery; openFilters: () => void; openPlaces: (nearby: boolean) => void }) {
  const { source, examples } = useMarketplace();
  const [now] = useState(() => Date.now());
  const { width, fontScale } = useWindowDimensions();
  // Five equal columns; with larger system text they widen and the row scrolls.
  const column = Math.max(69 * Math.max(1, fontScale), (Math.min(width, 760) - 40) / 5);
  const latest = latestBySeller(d.listings);
  const none = source === 'loading' || source === 'offline' ? undefined : <Empty title={d.searching ? 'Няма намерени продукти' : 'Тук още няма производители'}
    body={d.scope.kind === 'country' ? 'Опитай с друга дума или категория.' : 'Опитай с друго място, дума или категория.'}
    action={d.searching ? 'Изчисти търсенето' : d.scope.kind === 'country' ? undefined : 'Цяла България'}
    onPress={d.searching ? d.clear : () => d.choose({ kind: 'country' })}/>;
  return <View style={s.fill}>
    <View style={s.top}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Място: ${scopeName(d.scope)}. Смени`} style={s.place} onPress={() => openPlaces(false)}>
        <Text style={[text.screen, { flexShrink: 1 }]} numberOfLines={2}>{scopeName(d.scope)}</Text><ChevronDown size={22} color={c.ink}/>
      </Pressable>
      <IconButton label="Любими" onPress={() => router.push('/favourites')}><Heart size={23} color={c.green}/></IconButton>
    </View>
    <View style={s.search}><SearchBox d={d} placeholder="Какво търсиш?" openFilters={openFilters}/></View>
    <View style={s.categories}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryRow} keyboardShouldPersistTaps="handled" accessibilityRole="tablist">
        {categories.map((name) => {
          const on = d.filters.category === name;
          return <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: on }} style={[s.category, { width: column }, on && s.categoryOn]}
            onPress={() => d.change({ category: name })}>
            <CategoryDrawing category={name} size={34}/>
            <Text style={[s.categoryText, on && s.categoryTextOn]}>{shortCategory(name)}</Text>
          </Pressable>;
        })}
      </ScrollView>
    </View>
    <CatalogueNotice/>
    {examples && <Text style={s.examples}>Примерни данни</Text>}
    {d.filterNames.length > 0 && <View style={s.filters}>
      <Text style={[text.body, { flex: 1 }]}>{d.filterNames.join(', ')}</Text>
      <IconButton label="Нулирай филтрите" onPress={d.resetFilters}><X color={c.green} size={19}/></IconButton>
    </View>}
    {d.searching
      ? (d.items.length ? <Results items={d.items} from={d.applied} scope={d.scope} searched={!!d.filters.query.trim()} sort={d.sort}
        select={(key) => { if (key === 'nearest' && d.scope.kind !== 'near') openPlaces(true); else d.setSort(key); }}/> : none)
      : <FlatList data={d.sellers} keyExtractor={(f) => f.id} ItemSeparatorComponent={Band} ListEmptyComponent={none} contentContainerStyle={{ flexGrow: 1 }}
        renderItem={({ item: f }) => <Producer farmer={f} listings={d.listings.filter((p) => p.seller === f)} from={d.applied}
          note={[f.location, kilometres(d.scope, f), updatedText(latest.get(f.id) ?? 0, now)].filter(Boolean).join(', ')}/>}/>}
  </View>;
}

const Producer = memo(function Producer({ farmer: f, listings, note, from }: { farmer: Farmer; listings: Listing[]; note: string; from: Filters }) {
  return <View style={s.producer}>
    <View style={s.producerTop}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${f.name}, ${note}`} style={s.producerName} onPress={() => router.push(producerHref(f, from))}>
        <Text style={text.producer}>{f.name}</Text>
        <Text style={text.secondary}>{note}</Text>
      </Pressable>
      <ProducerHeart farmer={f}/>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
      {listings.map((p) => <ProductCard key={p.id} item={p} from={from} width={158}/>)}
    </ScrollView>
  </View>;
});

// Loading and connection problems, shown above both the market and the map.
export function CatalogueNotice() {
  const { source, retry } = useMarketplace();
  if (source !== 'loading' && source !== 'offline') return null;
  return <View style={s.notice}>
    <Text accessibilityLiveRegion="polite" style={text.body}>{source === 'loading' ? 'Зареждане на производителите…' : 'Няма връзка с каталога.'}</Text>
    {source === 'offline' && <Button label="Опитай пак" onPress={retry}/>}
  </View>;
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 4, paddingTop: 8 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, flexShrink: 1 },
  search: { paddingHorizontal: 16, paddingTop: 4 },
  categories: { borderBottomWidth: 1, borderColor: c.border, marginTop: 6 },
  categoryRow: { paddingHorizontal: 12, gap: 4 },
  category: { alignItems: 'center', gap: 5, paddingTop: 8, paddingBottom: 7, borderBottomWidth: 3, borderColor: 'transparent' },
  categoryOn: { borderColor: c.green },
  categoryText: { ...text.small, lineHeight: 16, textAlign: 'center' },
  categoryTextOn: { fontFamily: font.title, color: c.green },
  examples: { ...text.caption, paddingHorizontal: 16, paddingTop: 8 },
  filters: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4, backgroundColor: c.sage },
  notice: { padding: 16, gap: 10 },
  producer: { paddingTop: 10, paddingBottom: 14 },
  producerTop: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6 },
  producerName: { flex: 1, minHeight: 52, justifyContent: 'center', gap: 2 },
  strip: { paddingHorizontal: 16, paddingTop: 8, gap: 10 },
});
