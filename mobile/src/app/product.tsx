import { useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import credits from '../../assets/products/credits.json';
import { ProductHeart } from '../components/hearts';
import { ArrowLeft, ChevronRight } from '../components/icons';
import { PriceTag, ProductPhoto } from '../components/photo';
import { ProductCard } from '../components/product-grid';
import { ReportLink } from '../components/report';
import { Pressable } from '../components/touch';
import { Band, Button, Empty, goBack, IconButton, Page, Stepper } from '../components/ui';
import { basket, canRequest, useBasket } from '../lib/basket';
import { money, quantity, type Listing } from '../lib/catalogue';
import { findOffer, offersOf, producerHref, useMarketplace } from '../lib/market-context';
import { fulfilmentsFor, waysText } from '../lib/requests';
import { color as c, text } from '../theme';

export default function ProductScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const { market, source, liked, retry } = useMarketplace();
  const item = findOffer(market, id, mode) ?? liked.find((p) => p.id === id);
  if (item) return <Product key={item.id} item={item}/>;
  return <Page title="Продукт">
    {source === 'loading' ? <ActivityIndicator color={c.green} style={{ marginTop: 40 }}/>
      : source === 'offline' ? <Empty title="Няма връзка с каталога" action="Опитай пак" onPress={retry}/>
      : <Empty title="Тази обява вече я няма" action="Разгледай пазара" onPress={() => router.dismissTo('/')}/>}
  </Page>;
}

type Credit = { source: string; author: string; lic: string; licenseUrl?: string };

function Product({ item: p }: { item: Listing }) {
  const { market } = useMarketplace();
  const [count, setCount] = useState(p.minimum);
  const [added, setAdded] = useState(false);
  const inBasket = useBasket().find((e) => e.listing.id === p.id);
  const more = offersOf(market, p.seller, p.wholesale ? 'wholesale' : 'retail').filter((x) => x.id !== p.id);
  const credit = p.photoUrl ? undefined : (credits as Record<string, Credit>)[p.photo];
  // Delivery is a choice of each listing; the rest comes from the farm.
  const ways = [...fulfilmentsFor({ ...p.seller, offers_delivery: false }), ...(p.delivery ? ['delivery' as const] : [])];
  const requestable = canRequest(p);
  return <SafeAreaView style={s.safe} edges={['bottom', 'left', 'right']}>
    <View style={s.column}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <View><ProductPhoto item={p} style={s.photo}/><PriceTag item={p} large/></View>
        <View style={s.section}>
          <Text accessibilityRole="header" style={text.product}>{p.name}</Text>
          <Pressable accessibilityRole="link" style={s.seller} onPress={() => router.push(producerHref(p.seller, p.wholesale ? 'wholesale' : 'retail'))}>
            <Text style={[text.link, { flexShrink: 1 }]}>{p.seller.name}, {p.seller.location}</Text><ChevronRight size={19} color={c.green}/>
          </Pressable>
          <Text style={text.secondary}>{p.available ? 'В наличност' : 'Изчерпано'}. {waysText(ways)}.</Text>
          <Text style={text.secondary}>{p.wholesale ? 'На едро от ' + quantity(p, p.minimum) : p.seller.sales === 'both' ? 'На дребно, предлага се и на едро' : 'На дребно'}. Потвърдено на {new Date(p.updated).toLocaleDateString('bg-BG').replace(/\s*г\.$/, '')}.</Text>
          {p.sample && <Text style={s.sample}>Примерна обява. Заявки не се приемат.</Text>}
        </View>
        {more.length > 0 && <>
          <Band/>
          <Text accessibilityRole="header" style={s.more}>Още от този производител</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
            {more.map((x) => <ProductCard key={x.id} item={x} width={150}/>)}
          </ScrollView>
        </>}
        {(requestable || credit) && <View style={s.foot}>
          {requestable && <View style={s.reports}>
            <ReportLink type="listing" id={p.id} label="Докладвай обявата"/>
            <ReportLink type="farm" id={p.seller.id} label="Докладвай фермата"/>
          </View>}
          {credit && <View style={s.credit}>
            <Text style={text.caption}>Снимка: {credit.author}</Text>
            <Pressable accessibilityRole="link" style={s.creditLink} onPress={() => Linking.openURL(credit.source)}><Text style={s.creditText}>Wikimedia Commons, {credit.lic}</Text></Pressable>
            {credit.licenseUrl && <Pressable accessibilityRole="link" style={s.creditLink} onPress={() => Linking.openURL(credit.licenseUrl!)}><Text style={s.creditText}>Лиценз</Text></Pressable>}
          </View>}
        </View>}
      </ScrollView>
      <SafeAreaView style={s.over} edges={['top']} pointerEvents="box-none">
        <IconButton label="Назад" onPress={goBack} style={s.round}><ArrowLeft size={22} color={c.ink}/></IconButton>
        <ProductHeart item={p} style={s.round}/>
      </SafeAreaView>
      {requestable && p.available && <View style={s.bar}>
        {added && inBasket && <View style={s.added}>
          <Text accessibilityLiveRegion="polite" style={[text.secondary, { flexShrink: 1 }]}>В кошницата: {quantity(p, inBasket.quantity)}</Text>
          <Pressable accessibilityRole="button" style={s.creditLink} onPress={() => router.push('/basket')}><Text style={text.link}>Виж кошницата</Text></Pressable>
        </View>}
        <View style={s.buy}>
          <Stepper name={p.name} value={quantity(p, count)} atMinimum={count <= p.minimum} less={() => setCount(count - 1)} more={() => setCount(count + 1)}/>
          <Button tone="orange" style={{ flexGrow: 1, flexBasis: 170 }} label={`${added ? 'Добави още' : 'В кошницата'}, ${money(p.cents * count)}`}
            onPress={() => { basket.add(p, count); setAdded(true); }}/>
        </View>
      </View>}
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.cream },
  column: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  photo: { width: '100%', aspectRatio: 390 / 346, borderRadius: 0 },
  section: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
  sample: { ...text.strong, marginTop: 10 },
  more: { ...text.producer, fontSize: 17, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  strip: { paddingHorizontal: 16, gap: 10 },
  foot: { marginTop: 20, paddingHorizontal: 16, paddingTop: 8, borderTopWidth: 1, borderColor: c.border },
  reports: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  credit: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 },
  creditLink: { minHeight: 48, justifyContent: 'center' },
  creditText: { ...text.caption, color: c.green, textDecorationLine: 'underline' },
  over: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12 },
  round: { borderRadius: 24, backgroundColor: c.white },
  bar: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderColor: c.border, backgroundColor: c.cream },
  added: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, marginTop: -8 },
  buy: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
