// The Добави tab: sign in, then "Започни да продаваш" creates a farm the person owns.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { Pressable } from './touch';
import { LocateFixed } from './icons';
import { AccountPanel } from './account';
import { anchors } from '../data/anchors';
import { provinces, regions } from '../data/regions';
import { authMessage } from '../lib/auth';
import { emptyFarm, ewkt, farmProblem, provinceAt, publicPoint, type FarmForm, type Sales } from '../lib/seller';
import { supabase } from '../lib/supabase';
import { useSession } from '../lib/use-session';
import { color as c, font } from '../theme';

export type MyFarm = { id: string; name: string; settlement: string; role: 'owner' | 'member' };

export function useMyFarms(userId: string | undefined) {
  const [result, setResult] = useState<{ userId: string; farms: MyFarm[] } | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    supabase.from('farm_members').select('role,farm:farms(id,name,settlement)').eq('user_id', userId).then(({ data }) => {
      if (cancelled) return;
      setResult({ userId, farms: (data ?? []).flatMap((m: any) => (m.farm ? [{ ...m.farm, role: m.role }] : [])) });
    });
    return () => { cancelled = true; };
  }, [userId, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  // Results for a previous account never show for the next one.
  return { farms: result && result.userId === userId ? result.farms : null, reload };
}

const salesNames: Record<Sales, string> = { retail: 'На дребно', wholesale: 'На едро', both: 'И двете' };
const regionName = (code: string | null) => regions.find((r) => r.code === code)?.name ?? '';

export function SellerTab() {
  const { session, ready, available } = useSession();
  const { farms, reload } = useMyFarms(session?.user.id);
  if (!available) return <Text style={s.body}>Продажбата изисква връзка със сървъра.</Text>;
  if (!ready) return <ActivityIndicator color={c.green}/>;
  if (!session) return <View style={s.gap}>
    <Text style={s.heading}>Започни да продаваш</Text>
    <Text style={s.body}>Влез в профила си, за да предлагаш продукцията си на купувачи наблизо.</Text>
    <AccountPanel/>
  </View>;
  if (!farms) return <ActivityIndicator color={c.green}/>;
  if (!farms.length) return <FarmSetup created={reload}/>;
  return <View style={s.gap}>
    <Text style={s.heading}>Моите продажби</Text>
    {farms.map((f) => <View key={f.id} style={s.farm}>
      <Text style={s.name}>{f.name}</Text>
      <Text style={s.muted}>{f.settlement} · {f.role === 'owner' ? 'собственик' : 'член'}</Text>
    </View>)}
    <Text style={s.body}>Пускането на обяви идва в следващата стъпка.</Text>
  </View>;
}

function FarmSetup({ created }: { created: () => void }) {
  const [form, setForm] = useState<FarmForm>(emptyFarm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [pickRegion, setPickRegion] = useState(false);
  const set = <K extends keyof FarmForm>(key: K, value: FarmForm[K]) => { setForm((f) => ({ ...f, [key]: value })); setError(''); };

  async function locate() {
    setLocating(true); setError('');
    try {
      if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExpoLocation')) {
        setError('GPS не е наличен в тази версия. Избери областта ръчно.'); return;
      }
      const Location = await import('expo-location');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) { setError('Нямаме достъп до местоположението. Избери областта ръчно.'); return; }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const point: [number, number] = [coords.longitude, coords.latitude];
      const code = provinceAt(point, provinces.features as any);
      if (!code) { setError('Местоположението ти е извън България. Избери областта ръчно.'); return; }
      setForm((f) => ({ ...f, exactPoint: point, regionCode: code }));
      setPickRegion(false);
    } catch {
      setError('Не успяхме да определим местоположението. Избери областта ръчно.');
    } finally {
      setLocating(false);
    }
  }

  async function submit() {
    const problem = farmProblem(form);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    // Without GPS the pin sits at the province's display point until the seller adds a location.
    const pin = form.exactPoint ? publicPoint(form.exactPoint) : anchors[form.regionCode!];
    const { data, error: failed } = await supabase!.from('farms').insert({
      name: form.name.trim(), settlement: form.settlement.trim(), description: form.description.trim(),
      region_code: form.regionCode, public_point: ewkt(pin), sales: form.sales,
      offers_pickup: form.offersPickup, offers_delivery: form.offersDelivery,
      delivery_radius_km: form.offersDelivery ? Number(form.deliveryKm) : null,
      market_note: form.marketNote.trim() || null,
    }).select('id').single();
    if (failed || !data) { setBusy(false); setError(authMessage(failed)); return; }
    const { error: privateFailed } = await supabase!.from('farm_private').insert({
      farm_id: data.id, exact_address: form.address.trim() || null,
      exact_point: form.exactPoint ? ewkt(form.exactPoint) : null,
      phone: form.phone.trim() || null, show_phone: form.showPhone,
    });
    setBusy(false);
    if (privateFailed) { setError('Фермата е създадена, но адресът не се запази. Опитай пак от настройките.'); }
    created();
  }

  const input = (label: string, key: 'name' | 'settlement' | 'description' | 'marketNote' | 'address' | 'phone' | 'deliveryKm', extra: object = {}) =>
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput value={form[key]} onChangeText={(v) => set(key, v)} style={s.input} placeholderTextColor={c.muted}
        accessibilityLabel={label} editable={!busy} {...extra}/>
    </View>;
  const toggle = (label: string, key: 'offersPickup' | 'offersDelivery' | 'showPhone') =>
    <View style={s.toggle}>
      <Text style={[s.body, { flex: 1 }]}>{label}</Text>
      <Switch value={form[key]} onValueChange={(v) => set(key, v)} trackColor={{ true: c.green }} accessibilityLabel={label}/>
    </View>;

  return <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
    <Text style={s.heading}>Започни да продаваш</Text>
    <Text style={s.body}>Разкажи за стопанството си. Купувачите виждат само селото и приблизителна точка на картата.</Text>

    {input('Име на фермата', 'name', { placeholder: 'напр. Ферма Златна нива' })}
    {input('Населено място', 'settlement', { placeholder: 'напр. Арбанаси' })}
    {input('Кратко описание (по желание)', 'description', { multiline: true, style: [s.input, s.multiline] })}

    <Text style={s.label}>Местоположение</Text>
    <Pressable accessibilityRole="button" style={s.gps} disabled={locating} onPress={locate}>
      <LocateFixed size={19} color={c.white}/><Text style={s.gpsText}>{locating ? 'Търсене…' : 'Използвай местоположението ми'}</Text>
    </Pressable>
    {!!form.regionCode && <Text style={s.note}>
      {form.exactPoint ? 'Местоположението е записано. ' : ''}Област {regionName(form.regionCode)}.
    </Text>}
    <Pressable accessibilityRole="button" style={s.row} onPress={() => setPickRegion((v) => !v)}>
      <Text style={s.link}>{pickRegion ? 'Скрий областите' : 'Избери областта ръчно'}</Text>
    </Pressable>
    {pickRegion && <View style={s.regions}>
      {regions.map((r) => <Pressable key={r.code} accessibilityRole="radio" accessibilityState={{ checked: form.regionCode === r.code }}
        style={[s.region, form.regionCode === r.code && s.selected]}
        onPress={() => { setForm((f) => ({ ...f, regionCode: r.code, exactPoint: null })); setPickRegion(false); setError(''); }}>
        <Text style={s.body}>{r.name}</Text>
      </Pressable>)}
    </View>}

    <Text style={s.label}>Как продаваш</Text>
    <View style={s.segments}>
      {(Object.keys(salesNames) as Sales[]).map((k) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: form.sales === k }}
        style={[s.segment, form.sales === k && s.selected]} onPress={() => set('sales', k)}>
        <Text style={form.sales === k ? s.link : s.body}>{salesNames[k]}</Text>
      </Pressable>)}
    </View>

    <Text style={s.label}>Как купувачите взимат продукцията</Text>
    {toggle('Вземане от фермата', 'offersPickup')}
    {toggle('Доставка', 'offersDelivery')}
    {form.offersDelivery && input('Доставка до (км)', 'deliveryKm', { keyboardType: 'number-pad', maxLength: 3 })}
    {input('Пазар или сергия (по желание)', 'marketNote', { placeholder: 'напр. Пазар Търново, събота 8–12' })}

    <Text style={s.label}>Скрити данни</Text>
    <Text style={s.muted}>Виждат се само от купувач, чиято заявка си приел.</Text>
    {input('Точен адрес (по желание)', 'address')}
    {input('Телефон (по желание)', 'phone', { keyboardType: 'phone-pad', autoComplete: 'tel' })}
    {toggle('Показвай телефона след приета заявка', 'showPhone')}

    {!!error && <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text>}
    <Pressable accessibilityRole="button" style={[s.primary, busy && { opacity: 0.7 }]} disabled={busy} onPress={submit}>
      {busy ? <ActivityIndicator color={c.white}/> : <Text style={s.primaryText}>Създай фермата</Text>}
    </Pressable>
  </ScrollView>;
}

const s = StyleSheet.create({
  gap: { gap: 10, paddingBottom: 24 },
  heading: { fontSize: 24, fontFamily: font.title, color: c.ink },
  name: { fontFamily: font.title, fontSize: 18, color: c.ink },
  body: { fontSize: 16, lineHeight: 23, color: c.ink, fontFamily: font.regular },
  muted: { fontSize: 15, fontFamily: font.regular, color: c.muted },
  link: { fontSize: 16, color: c.green, fontFamily: font.bold },
  label: { fontSize: 15, fontFamily: font.bold, color: c.ink, marginTop: 6 },
  field: { gap: 4 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink },
  multiline: { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' },
  farm: { paddingVertical: 10, borderBottomWidth: 1, borderColor: c.border, gap: 2 },
  gps: { minHeight: 50, borderRadius: 8, backgroundColor: c.green, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  gpsText: { color: c.white, fontFamily: font.bold, fontSize: 16 },
  note: { fontSize: 15, lineHeight: 21, color: c.ink, fontFamily: font.regular, backgroundColor: c.sage, padding: 10, borderRadius: 8 },
  row: { minHeight: 48, justifyContent: 'center' },
  regions: { borderTopWidth: 1, borderColor: c.border },
  region: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderBottomWidth: 1, borderColor: c.border },
  selected: { backgroundColor: c.sage },
  segments: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  error: { fontSize: 15, color: '#A33A2B', fontFamily: font.medium },
  primary: { minHeight: 52, borderRadius: 8, backgroundColor: c.orange, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  primaryText: { fontSize: 16, color: c.ink, fontFamily: font.bold },
});
