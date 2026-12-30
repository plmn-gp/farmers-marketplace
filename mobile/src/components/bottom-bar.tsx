// The orange basket bar and the menu under it.
import { StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { basketSummary, useBasket } from '../lib/basket';
import { money } from '../lib/catalogue';
import { tabs, type Tab } from '../lib/navigation';
import { color as c, font, text } from '../theme';
import { ChevronRight, Map as MapIcon, Plus, ShoppingBag, Store, UserRound } from './icons';
import { Pressable } from './touch';

const icons = { 'Пазар': Store, 'Карта': MapIcon, 'Добави': Plus, 'Заявки': ShoppingBag, 'Профил': UserRound };

export function BasketBar() {
  const entries = useBasket();
  if (!entries.length) return null;
  const { label, cents } = basketSummary(entries);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${money(cents)}. Отвори кошницата`} style={s.basket}
    onPress={() => router.push('/basket')}>
    <ShoppingBag size={22} color={c.ink}/>
    <Text style={[text.strong, { flex: 1 }]}>{label}</Text>
    <Text style={text.strong}>{money(cents)}</Text>
    <ChevronRight size={20} color={c.ink}/>
  </Pressable>;
}

export function BottomBar({ current }: { current: Tab }) {
  const path = usePathname();
  function go(tab: Tab) {
    if (tab === 'Добави') router.push('/add');
    else if (path === '/') router.setParams({ page: tab });
    else router.dismissTo({ pathname: '/', params: { page: tab } });
  }
  return <>
    <BasketBar/>
    <View style={s.nav} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const Icon = icons[tab], on = tab === current, add = tab === 'Добави';
        return <Pressable key={tab} accessibilityRole={add ? 'button' : 'tab'} accessibilityLabel={add ? 'Добави обява' : tab}
          accessibilityState={add ? undefined : { selected: on }} onPress={() => go(tab)} style={s.item}>
          <View style={add ? s.add : s.icon}><Icon size={24} strokeWidth={on ? 2.3 : 1.8} color={on ? c.green : c.ink}/></View>
          <Text style={[s.label, on && s.on]}>{tab}</Text>
        </Pressable>;
      })}
    </View>
  </>;
}

const s = StyleSheet.create({
  basket: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: c.orange },
  nav: { flexDirection: 'row', justifyContent: 'center', backgroundColor: c.cream, borderTopWidth: 1, borderColor: c.border, paddingTop: 5, paddingBottom: 8 },
  item: { flex: 1, maxWidth: 176, minHeight: 66, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  icon: { height: 34, justifyContent: 'center' },
  add: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: c.orange },
  label: { ...text.small, textAlign: 'center' },
  on: { color: c.green, fontFamily: font.title },
});
