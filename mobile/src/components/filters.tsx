import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { categories } from '../data/farmers';
import type { Mode } from '../lib/catalogue';
import { sellerCount } from '../lib/discovery';
import { modeNames, type Discovery } from '../lib/use-discovery';
import { color as c, font, text } from '../theme';
import { CategoryDrawing } from './drawings';
import { Check, Search, SlidersHorizontal, X } from './icons';
import { Pressable } from './touch';
import { Button, IconButton } from './ui';

export function SearchBox({ d, placeholder, openFilters, floating }: { d: Discovery; placeholder: string; openFilters: () => void; floating?: boolean }) {
  const filtered = d.filterNames.length > 0;
  return <View style={[s.search, floating && s.floating]}>
    <Search color={c.muted} size={21}/>
    <TextInput value={d.filters.query} onChangeText={(query) => d.change({ query })} style={s.input} placeholder={placeholder} placeholderTextColor={c.muted}
      accessibilityLabel="Търсене" returnKeyType="search"/>
    {!!d.filters.query && <IconButton label="Изчисти търсенето" onPress={() => d.change({ query: '' })}><X color={c.green} size={19}/></IconButton>}
    <IconButton label={filtered ? 'Филтри, включени: ' + d.filterNames.join(', ') : 'Филтри'} onPress={openFilters}>
      <SlidersHorizontal color={c.green} size={21}/>{filtered && <View style={s.dot}/>}
    </IconButton>
  </View>;
}

export function Filters({ d, close, products }: { d: Discovery; close: () => void; products: boolean }) {
  const option = (role: 'radio' | 'checkbox', label: string, on: boolean, press: () => void, icon?: React.ReactNode) =>
    <Pressable key={label} accessibilityRole={role} accessibilityState={{ checked: on }} style={[s.option, on && s.on]} onPress={press}>
      {icon}<Text style={[text.body, { flex: 1 }]}>{label}</Text>{on && <Check size={20} color={c.green}/>}
    </Pressable>;
  const found = products ? `${d.items.length} ${d.items.length === 1 ? 'обява' : 'обяви'}` : sellerCount(d.sellers.length);
  return <Modal transparent animationType="fade" onRequestClose={close}>
    <SafeAreaView style={s.overlay}>
      <View style={s.dialog}>
        <View style={s.head}><Text accessibilityRole="header" style={[text.sub, { flex: 1 }]}>Филтри</Text>
          <IconButton label="Затвори" onPress={close}><X color={c.ink}/></IconButton></View>
        <ScrollView contentContainerStyle={s.list}>
          <Text style={s.label}>Вид продажба</Text>
          {(Object.keys(modeNames) as Mode[]).map((m) => option('radio', modeNames[m], d.filters.mode === m, () => d.change({ mode: m })))}
          <Text style={s.label}>Категория</Text>
          {categories.map((name) => option('radio', name === 'Всички' ? 'Всички категории' : name, d.filters.category === name, () => d.change({ category: name }), <CategoryDrawing category={name} size={28}/>))}
          <Text style={s.label}>Наличност и получаване</Text>
          {option('checkbox', 'Само налични', d.filters.available, () => d.change({ available: !d.filters.available }))}
          {option('checkbox', 'С доставка', d.filters.delivery, () => d.change({ delivery: !d.filters.delivery }))}
        </ScrollView>
        <Button label={`Покажи ${found}`} onPress={close} style={{ margin: 16 }}/>
      </View>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingLeft: 14, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white },
  floating: { borderColor: c.white, boxShadow: '0px 1px 6px rgba(32,40,32,0.18)' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingLeft: 10, fontSize: 16, fontFamily: font.regular, color: c.ink },
  dot: { position: 'absolute', top: 10, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: c.orange },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,40,30,0.38)', padding: 12 },
  dialog: { width: '100%', maxWidth: 480, maxHeight: '94%', borderRadius: 12, backgroundColor: c.cream },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 16, paddingRight: 4 },
  list: { paddingHorizontal: 16 },
  label: { ...text.strong, marginTop: 14, marginBottom: 4 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 12, borderBottomWidth: 1, borderColor: c.border },
  on: { backgroundColor: c.sage },
});
