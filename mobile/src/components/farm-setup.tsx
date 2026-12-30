// "Започни да продаваш": creates a farm the person owns.
import { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { provinces, regions } from '../data/regions';
import { authMessage } from '../lib/auth';
import { emptyFarm, ewkt, farmProblem, hasDistricts, placeName, provinceAt, settlementLabel, type District, type FarmForm, type Sales, type Settlement } from '../lib/seller';
import { supabase } from '../lib/supabase';
import { color as c, font, text } from '../theme';
import { LocateFixed } from './icons';
import { Pressable } from './touch';
import { Button } from './ui';

const salesNames: Record<Sales, string> = { retail: 'На дребно', wholesale: 'На едро', both: 'И двете' };
const regionName = (code: string | null) => regions.find((r) => r.code === code)?.name ?? '';

export function FarmSetup({ created }: { created: (privateSaved: boolean) => void }) {
  const [form, setForm] = useState<FarmForm>(emptyFarm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<Settlement[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  function choose(o: Settlement | null) {
    setForm((f) => ({ ...f, settlement: o, district: null })); setOptions([]); setDistricts([]); setError('');
    if (o && hasDistricts(o)) supabase!.from('districts').select('id,name').eq('settlement_id', o.id).order('name')
      .then(({ data }) => setDistricts((data ?? []) as District[]));
  }
  const set = <K extends keyof FarmForm>(key: K, value: FarmForm[K]) => { setForm((f) => ({ ...f, [key]: value })); setError(''); };

  async function locate() {
    setLocating(true); setError('');
    try {
      if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExpoLocation')) {
        setError('GPS не е наличен в тази версия. Потърси селото по име.'); return;
      }
      const Location = await import('expo-location');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) { setError('Нямаме достъп до местоположението. Потърси селото по име.'); return; }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const point: [number, number] = [coords.longitude, coords.latitude];
      if (!provinceAt(point, provinces.features as any)) { setError('Местоположението ти е извън България. Потърси селото по име.'); return; }
      // The exact point stays private; it only suggests the nearest settlements, and the seller confirms one.
      setForm((f) => ({ ...f, exactPoint: point }));
      const { data } = await supabase!.rpc('nearest_settlements', { lng: point[0], lat: point[1] });
      setOptions((data ?? []) as Settlement[]);
    } catch {
      setError('Не успяхме да определим местоположението. Потърси селото по име.');
    } finally {
      setLocating(false);
    }
  }

  async function submit() {
    const problem = farmProblem(form);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    // The server puts the farm at the centre of the chosen settlement.
    const place = form.settlement!;
    const { data, error: failed } = await supabase!.from('farms').insert({
      name: form.name.trim(), settlement: placeName(place, form.district), settlement_id: place.id, district_id: form.district?.id ?? null,
      description: form.description.trim(),
      region_code: place.region_code, sales: form.sales,
      offers_pickup: form.offersPickup, offers_delivery: form.offersDelivery,
      delivery_radius_km: form.offersDelivery ? Number(form.deliveryKm) : null,
      market_note: form.marketNote.trim() || null,
    }).select('id').single();
    if (failed || !data) { setBusy(false); setError(authMessage(failed)); return; }
    const { error: privateFailed } = await supabase!.from('farm_private').insert({
      farm_id: data.id, exact_address: form.address.trim() || null,
      exact_point: form.exactPoint ? ewkt(form.exactPoint) : null,
      phone: form.phone.trim() || null,
    });
    setBusy(false);
    // The automatic address check runs on the server; if Google or the key is missing it simply stays unchecked.
    if (!privateFailed) supabase!.functions.invoke('check-address', { body: { farm_id: data.id } }).catch(() => {});
    created(!privateFailed);
  }

  async function search(text: string) {
    setQuery(text); setError('');
    if (text.trim().length < 2) { setOptions([]); return; }
    const { data } = await supabase!.rpc('search_settlements', { q: text });
    setOptions((data ?? []) as Settlement[]);
  }
  const input = (label: string, key: 'name' | 'description' | 'marketNote' | 'address' | 'phone' | 'deliveryKm', extra: object = {}) =>
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput value={form[key]} onChangeText={(v) => set(key, v)} style={s.input} placeholderTextColor={c.muted}
        accessibilityLabel={label} editable={!busy} {...extra}/>
    </View>;
  const toggle = (label: string, key: 'offersPickup' | 'offersDelivery') =>
    <View style={s.toggle}>
      <Text style={[text.body, { flex: 1 }]}>{label}</Text>
      <Switch value={form[key]} onValueChange={(v) => set(key, v)} trackColor={{ true: c.green, false: '#A7AC9E' }} accessibilityLabel={label}/>
    </View>;

  return <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
    <Text style={text.body}>Разкажи за стопанството си. Купувачите виждат само селото и приблизителна точка на картата.</Text>

    {input('Име на фермата', 'name', { placeholder: 'напр. Ферма Златна нива' })}
    {input('Кратко описание (по желание)', 'description', { multiline: true, style: [s.input, s.multiline] })}

    <Text style={s.label}>Населено място</Text>
    {form.settlement ? <View style={s.row}>
      <Text style={[text.body, { flex: 1 }]}>{settlementLabel(form.settlement, regionName)}</Text>
      <Pressable accessibilityRole="button" style={s.row} onPress={() => { choose(null); setQuery(''); }}>
        <Text style={text.link}>Смени</Text></Pressable>
    </View> : <>
      <TextInput value={query} onChangeText={search} style={s.input} placeholder="Започни да пишеш, напр. Арбанаси" placeholderTextColor={c.muted}
        accessibilityLabel="Населено място" editable={!busy}/>
      <Pressable accessibilityRole="button" style={s.gps} disabled={locating} onPress={locate}>
        <LocateFixed size={19} color={c.green}/><Text style={s.gpsText}>{locating ? 'Търсене…' : 'Предложи по местоположението ми'}</Text>
      </Pressable>
      {options.map((o) => <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: false }} style={s.region}
        onPress={() => choose(o)}>
        <Text style={text.body}>{settlementLabel(o, regionName)}</Text>
      </Pressable>)}
    </>}
    {hasDistricts(form.settlement) && <>
      <Text style={s.label}>Район</Text>
      <View style={s.regions}>{districts.map((d) => <Pressable key={d.id} accessibilityRole="radio" accessibilityState={{ checked: form.district?.id === d.id }}
        style={[s.region, form.district?.id === d.id && s.selected]} onPress={() => set('district', d)}>
        <Text style={text.body}>{d.name}</Text></Pressable>)}</View>
    </>}
    <Text style={text.secondary}>На картата фермата стои в центъра на населеното място (в София, Пловдив и Варна: на района). Точният адрес не се показва на купувачите.</Text>
    <Text style={text.secondary} accessibilityRole="link" onPress={() => Linking.openURL('https://www.geonames.org')}>Населени места: GeoNames, CC BY 4.0. Райони на Пловдив и Варна: © OpenStreetMap</Text>

    <Text style={s.label}>Как продаваш</Text>
    <View style={s.segments}>
      {(Object.keys(salesNames) as Sales[]).map((k) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: form.sales === k }}
        style={[s.segment, form.sales === k && s.selected]} onPress={() => set('sales', k)}>
        <Text style={form.sales === k ? text.link : text.body}>{salesNames[k]}</Text>
      </Pressable>)}
    </View>

    <Text style={s.label}>Как купувачите взимат продукцията</Text>
    {toggle('Вземане от фермата', 'offersPickup')}
    {toggle('Доставка по договаряне', 'offersDelivery')}
    {form.offersDelivery && input('Доставка до (км)', 'deliveryKm', { keyboardType: 'number-pad', maxLength: 3 })}
    {input('Пазар или сергия (по желание)', 'marketNote', { placeholder: 'напр. Пазар Търново, събота 8–12' })}

    <Text style={s.label}>Скрити данни</Text>
    <Text style={text.secondary}>Виждат се само от теб и екипа на приложението, за проверка. Приложението не ги показва на купувачи: ти решаваш какво да споделиш в чата.</Text>
    {input('Точен адрес', 'address')}
    {input('Телефон', 'phone', { keyboardType: 'phone-pad', autoComplete: 'tel' })}

    {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
    <Button label="Създай фермата" busy={busy} onPress={submit}/>
  </ScrollView>;
}

const s = StyleSheet.create({
  gap: { gap: 10, padding: 16, paddingBottom: 32 },
  label: { ...text.strong, marginTop: 8 },
  field: { gap: 6 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
  multiline: { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' },
  gps: { minHeight: 50, borderRadius: 8, borderWidth: 1, borderColor: c.green, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  gpsText: { ...text.link, flexShrink: 1 },
  row: { minHeight: 48, justifyContent: 'center' },
  regions: { borderTopWidth: 1, borderColor: c.border },
  region: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderBottomWidth: 1, borderColor: c.border },
  selected: { backgroundColor: c.sage },
  segments: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, minHeight: 50, borderRadius: 8, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
});
