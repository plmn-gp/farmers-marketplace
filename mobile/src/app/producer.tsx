import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar } from '../components/bottom-bar';
import { ProducerHeart } from '../components/hearts';
import { ArrowLeft, EllipsisVertical, MapPin, ShoppingBag } from '../components/icons';
import { Grid } from '../components/product-grid';
import { ReportLink } from '../components/report';
import { Band, Button, Empty, goBack, IconButton } from '../components/ui';
import type { Farmer } from '../data/farmers';
import { canRequest } from '../lib/basket';
import { filtersFrom, hiddenText, listingsOf, noFilters, type Filters } from '../lib/catalogue';
import { useMarketplace } from '../lib/market-context';
import { fulfilmentsFor, waysText } from '../lib/requests';
import { color as c, text } from '../theme';

export default function ProducerScreen() {
  const { id, ...from } = useLocalSearchParams<{ id: string }>();
  const { market, saved, source, retry } = useMarketplace();
  const farmer = market.farmers.find((f) => f.id === id) ?? saved.find((f) => f.id === id);
  return <SafeAreaView style={s.safe}>
    <View style={s.column}>
      {farmer ? <Producer farmer={farmer} from={filtersFrom(from)}/> : <>
        <IconButton label="Назад" onPress={goBack} style={s.back}><ArrowLeft size={22} color={c.ink}/></IconButton>
        {source === 'loading' ? <ActivityIndicator color={c.green}/>
          : source === 'offline' ? <Empty title="Няма връзка с каталога" action="Опитай пак" onPress={retry}/>
          : <Empty title="Този производител вече го няма" action="Разгледай пазара" onPress={() => router.dismissTo('/')}/>}
      </>}
    </View>
    <BottomBar current="Пазар"/>
  </SafeAreaView>;
}

function Producer({ farmer: f, from }: { farmer: Farmer; from: Filters }) {
  const { market, examples } = useMarketplace();
  const [menu, setMenu] = useState(false);
  const [all, setAll] = useState(false);
  const filters = all ? noFilters : from;
  const { shown, hidden } = listingsOf(market, f.id, filters);
  // Example producers are not real, so there is nothing to report.
  const real = listingsOf(market, f.id).shown.some(canRequest);
  const ways = fulfilmentsFor(f);
  return <ScrollView>
    <View style={s.top}>
      <IconButton label="Назад" onPress={goBack}><ArrowLeft size={22} color={c.ink}/></IconButton>
      <View style={{ flex: 1 }}/>
      <ProducerHeart farmer={f}/>
      {real && <IconButton label="Още действия" expanded={menu} onPress={() => setMenu(!menu)}><EllipsisVertical size={22} color={c.ink}/></IconButton>}
    </View>
    {menu && <View style={s.menu}><ReportLink type="farm" id={f.id} label="Докладвай фермата"/></View>}
    <View style={s.info}>
      <Text accessibilityRole="header" style={text.screen}>{f.name}</Text>
      <View style={s.line}><MapPin size={18} color={c.green}/><Text style={s.lineText}>{f.location}, приблизително място</Text></View>
      <View style={s.line}><ShoppingBag size={18} color={c.green}/>
        <Text style={s.lineText}>{waysText(ways)}{f.market_note ? `. ${f.market_note}` : ''}</Text></View>
      {!!f.description && <Text style={[text.body, { marginTop: 6 }]}>{f.description}</Text>}
      {(examples || (shown.length > 0 && shown.every((p) => p.sample))) && <Text style={text.strong}>Примерен профил</Text>}
    </View>
    <Band/>
    {shown.length > 0 && <Grid items={shown} from={filters} note={(p) => (p.available ? 'В наличност' : '')}/>}
    {!shown.length && !hidden && <Text style={[text.body, { padding: 16 }]}>Няма активни обяви в момента.</Text>}
    {hidden > 0 && <View style={s.hidden}>
      <Text style={text.body}>{hiddenText(hidden, shown.length > 0)}.</Text>
      <Button tone="plain" label="Покажи всички" onPress={() => setAll(true)}/>
    </View>}
  </ScrollView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.cream },
  column: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' },
  back: { margin: 4 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingTop: 6 },
  menu: { paddingHorizontal: 16 },
  hidden: { gap: 10, padding: 16, borderTopWidth: 1, borderColor: c.border },
  info: { paddingHorizontal: 16, paddingBottom: 14, gap: 6 },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  lineText: { ...text.body, flex: 1, lineHeight: 20, color: c.muted },
});
