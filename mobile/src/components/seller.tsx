// The Добави tab: sign in, then "Започни да продаваш" creates a farm the person owns.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { Pressable } from './touch';
import { LocateFixed } from './icons';
import { AccountPanel } from './account';
import { provinces, regions } from '../data/regions';
import { authMessage } from '../lib/auth';
import { money } from '../lib/catalogue';
import { availabilityNames, emptyListing, type Availability } from '../lib/listing';
import { ListingEditor, type EditableListing } from './listing-editor';
import { contactProblem, emptyFarm, ewkt, farmProblem, hasDistricts, placeName, provinceAt, settlementLabel, type District, type FarmForm, type Sales, type Settlement } from '../lib/seller';
import { supabase } from '../lib/supabase';
import { useSession } from '../lib/use-session';
import { color as c, font } from '../theme';

export type MyFarm = { id: string; name: string; settlement: string; role: 'owner' | 'member'; approved_at: string | null;
  hidden_at: string | null; review_requested_at: string | null };

export function useMyFarms(userId: string | undefined) {
  const [result, setResult] = useState<{ userId: string; farms: MyFarm[] } | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    supabase.from('farm_members').select('role,farm:farms(id,name,settlement,approved_at,hidden_at,review_requested_at)').eq('user_id', userId).then(({ data }) => {
      if (cancelled) return;
      setResult({ userId, farms: (data ?? []).flatMap((m: any) => (m.farm ? [{ ...m.farm, role: m.role }] : [])) });
    });
    return () => { cancelled = true; };
  }, [userId, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  // Results for a previous account never show for the next one.
  return { farms: result && result.userId === userId ? result.farms : null, reload };
}

// The farm's saved address and phone: seen by the farm and the team only.
function FarmDetails({ farmId, saved }: { farmId: string; saved: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ address: string; phone: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    supabase!.from('farm_private').select('exact_address,phone').eq('farm_id', farmId).maybeSingle().then(({ data }) => {
      if (!cancelled) setForm({ address: data?.exact_address ?? '', phone: data?.phone ?? '' });
    });
    return () => { cancelled = true; };
  }, [open, farmId]);
  async function save() {
    if (!form) return;
    const problem = contactProblem(form.address, form.phone);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    const { error: failed } = await supabase!.from('farm_private')
      .upsert({ farm_id: farmId, exact_address: form.address.trim(), phone: form.phone.trim() }, { onConflict: 'farm_id' });
    setBusy(false);
    if (failed) { setError(authMessage(failed)); return; }
    supabase!.functions.invoke('check-address', { body: { farm_id: farmId } }).catch(() => {});
    setDone(true); setOpen(false); saved();
  }
  if (!open) return <View style={{ gap: 4 }}>
    <Pressable accessibilityRole="button" style={s.secondary} onPress={() => { setDone(false); setOpen(true); }}>
      <Text style={s.secondaryText}>Адрес и телефон на фермата</Text></Pressable>
    {done && <Text style={s.muted}>Запазено.</Text>}
  </View>;
  return <View style={s.farm}>
    <Text style={s.name}>Адрес и телефон</Text>
    <Text style={s.muted}>Нужни са на екипа, за да провери фермата. Купувачите не ги виждат: ти решаваш какво да изпратиш в чата.</Text>
    {!form ? <ActivityIndicator color={c.green}/> : <>
      <View style={s.field}><Text style={s.label}>Точен адрес</Text>
        <TextInput value={form.address} onChangeText={(address) => setForm({ ...form, address })} style={s.input} maxLength={300} accessibilityLabel="Точен адрес" editable={!busy}/></View>
      <View style={s.field}><Text style={s.label}>Телефон</Text>
        <TextInput value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} style={s.input} keyboardType="phone-pad" autoComplete="tel" accessibilityLabel="Телефон" editable={!busy}/></View>
    </>}
    {!!error && <Text style={s.error}>{error}</Text>}
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable accessibilityRole="button" style={[s.primary, { flex: 1 }]} disabled={busy || !form} onPress={save}><Text style={s.primaryText}>Запази</Text></Pressable>
      <Pressable accessibilityRole="button" style={[s.secondary, { flex: 1 }]} onPress={() => setOpen(false)}><Text style={s.secondaryText}>Отказ</Text></Pressable>
    </View>
  </View>;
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
    {farms.map((f) => <FarmListings key={f.id} farm={f} reloadFarms={reload}/>)}
  </View>;
}

type Row = {
  id: string; title: string; description: string; price_cents: number; unit: string; min_quantity: number;
  wholesale: boolean; availability: Availability; offers_delivery: boolean; confirmed_at: string;
  category: { name_bg: string } | null; listing_photos: { storage_path: string; sort: number }[];
};
const DAY = 86400000;
const photoUrl = (path: string) => supabase!.storage.from('listing-photos').getPublicUrl(path).data.publicUrl;

function FarmListings({ farm, reloadFarms }: { farm: MyFarm; reloadFarms: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<EditableListing | 'new' | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    let cancelled = false;
    supabase!.from('listings')
      .select('id,title,description,price_cents,unit,min_quantity,wholesale,availability,offers_delivery,confirmed_at,category:categories(name_bg),listing_photos(storage_path,sort)')
      .eq('farm_id', farm.id).order('created_at', { ascending: false })
      .then(({ data, error: failed }) => {
        if (cancelled) return;
        if (failed) setError(authMessage(failed));
        setRows((data ?? []) as unknown as Row[]);
        setNow(Date.now());
      });
    return () => { cancelled = true; };
  }, [farm.id, version]);

  async function change(id: string, patch: Partial<Row>) {
    setError('');
    const { error: failed } = await supabase!.from('listings').update(patch).eq('id', id);
    if (failed) setError(authMessage(failed));
    reload();
  }
  async function remove(row: Row) {
    setDeleting(null); setError('');
    const paths = row.listing_photos.map((p) => p.storage_path);
    const { error: failed } = await supabase!.from('listings').delete().eq('id', row.id);
    if (failed) { setError(authMessage(failed)); return; }
    if (paths.length) await supabase!.storage.from('listing-photos').remove(paths);
    reload();
  }
  const edit = (r: Row) => setEditing({
    id: r.id,
    form: {
      title: r.title, category: r.category?.name_bg ?? emptyListing.category, description: r.description,
      price: (r.price_cents / 100).toFixed(2).replace('.', ','), unit: r.unit, minimum: String(r.min_quantity).replace('.', ','),
      wholesale: r.wholesale, availability: r.availability, delivery: r.offers_delivery,
    },
    photos: [...r.listing_photos].sort((a, b) => a.sort - b.sort)
      .map((p) => ({ uri: photoUrl(p.storage_path), path: p.storage_path, mime: 'image/jpeg' })),
  });

  return <View style={s.gap}>
    <View style={s.farm}>
      <Text style={s.name}>{farm.name}</Text>
      <Text style={s.muted}>{farm.settlement} · {farm.role === 'owner' ? 'собственик' : 'член'}</Text>
    </View>
    {farm.hidden_at ? <Text style={s.note}>Екипът скри фермата. Тя и обявите ѝ не се виждат от купувачите. Пиши ни, ако мислиш, че е грешка.</Text>
      : !farm.approved_at ? <Text style={s.note}>Фермата чака проверка от екипа. Дотогава тя и обявите ѝ не се виждат от купувачите. Можеш да добавяш обяви междувременно.</Text>
      : farm.review_requested_at ? <Text style={s.note}>Смени адреса или телефона, затова екипът ще провери фермата отново. Междувременно тя остава видима.</Text> : null}
    <FarmDetails farmId={farm.id} saved={reloadFarms}/>
    <Pressable accessibilityRole="button" style={s.primary} onPress={() => setEditing('new')}>
      <Text style={s.primaryText}>+ Нова обява</Text>
    </Pressable>
    {!!error && <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text>}
    {!rows ? <ActivityIndicator color={c.green}/> : !rows.length
      ? <Text style={s.body}>Още нямаш обяви. Добави първата си продукция.</Text>
      : rows.map((r) => {
        const days = Math.floor((now - Date.parse(r.confirmed_at)) / DAY);
        const stale = days >= 30;
        const first = [...r.listing_photos].sort((a, b) => a.sort - b.sort)[0];
        return <View key={r.id} style={s.listing}>
          <View style={s.listingTop}>
            {first ? <Image source={{ uri: photoUrl(first.storage_path) }} style={s.thumb}/> : <View style={[s.thumb, s.noPhoto]}/>}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.name}>{r.title}</Text>
              <Text style={s.body}>{money(r.price_cents)}/{r.unit}{r.wholesale ? ' · на едро' : ''}</Text>
              <Text style={[s.muted, (stale || r.availability === 'paused') && s.warn]}>
                {availabilityNames[r.availability]} · {stale ? 'скрита: потвърди я' : days === 0 ? 'потвърдена днес' : `потвърдена преди ${days} дни`}
              </Text>
            </View>
          </View>
          <View style={s.actions}>
            <Pressable accessibilityRole="button" style={s.action} onPress={() => edit(r)}><Text style={s.link}>Редактирай</Text></Pressable>
            <Pressable accessibilityRole="button" style={s.action} onPress={() => change(r.id, { availability: r.availability })}><Text style={s.link}>Потвърди</Text></Pressable>
            <Pressable accessibilityRole="button" style={s.action}
              onPress={() => change(r.id, { availability: r.availability === 'paused' ? 'available' : 'paused' })}>
              <Text style={s.link}>{r.availability === 'paused' ? 'Пусни' : 'Пауза'}</Text></Pressable>
            {deleting === r.id
              ? <Pressable accessibilityRole="button" style={s.action} onPress={() => remove(r)}><Text style={s.danger}>Изтрий завинаги</Text></Pressable>
              : <Pressable accessibilityRole="button" style={s.action} onPress={() => setDeleting(r.id)}><Text style={s.danger}>Изтрий</Text></Pressable>}
          </View>
        </View>;
      })}
    {editing && <ListingEditor farmId={farm.id} listing={editing === 'new' ? undefined : editing}
      close={() => setEditing(null)} saved={reload}/>}
  </View>;
}

function FarmSetup({ created }: { created: () => void }) {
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
    if (privateFailed) { setError('Фермата е създадена, но адресът не се запази. Добави го от „Адрес и телефон на фермата“.'); }
    created();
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
      <Text style={[s.body, { flex: 1 }]}>{label}</Text>
      <Switch value={form[key]} onValueChange={(v) => set(key, v)} trackColor={{ true: c.green }} accessibilityLabel={label}/>
    </View>;

  return <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
    <Text style={s.heading}>Започни да продаваш</Text>
    <Text style={s.body}>Разкажи за стопанството си. Купувачите виждат само селото и приблизителна точка на картата.</Text>

    {input('Име на фермата', 'name', { placeholder: 'напр. Ферма Златна нива' })}
    {input('Кратко описание (по желание)', 'description', { multiline: true, style: [s.input, s.multiline] })}

    <Text style={s.label}>Населено място</Text>
    {form.settlement ? <View style={s.row}>
      <Text style={[s.body, { flex: 1 }]}>{settlementLabel(form.settlement, regionName)}</Text>
      <Pressable accessibilityRole="button" style={s.row} onPress={() => { choose(null); setQuery(''); }}>
        <Text style={s.link}>Смени</Text></Pressable>
    </View> : <>
      <TextInput value={query} onChangeText={search} style={s.input} placeholder="Започни да пишеш, напр. Арбанаси" placeholderTextColor={c.muted}
        accessibilityLabel="Населено място" editable={!busy}/>
      <Pressable accessibilityRole="button" style={s.gps} disabled={locating} onPress={locate}>
        <LocateFixed size={19} color={c.white}/><Text style={s.gpsText}>{locating ? 'Търсене…' : 'Предложи по местоположението ми'}</Text>
      </Pressable>
      {options.map((o) => <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: false }} style={s.region}
        onPress={() => choose(o)}>
        <Text style={s.body}>{settlementLabel(o, regionName)}</Text>
      </Pressable>)}
    </>}
    {hasDistricts(form.settlement) && <>
      <Text style={s.label}>Район</Text>
      <View style={s.regions}>{districts.map((d) => <Pressable key={d.id} accessibilityRole="radio" accessibilityState={{ checked: form.district?.id === d.id }}
        style={[s.region, form.district?.id === d.id && s.selected]} onPress={() => set('district', d)}>
        <Text style={s.body}>{d.name}</Text></Pressable>)}</View>
    </>}
    <Text style={s.muted}>На картата фермата стои в центъра на населеното място (в София, Пловдив и Варна: на района). Точният адрес не се показва на купувачите.</Text>
    <Text style={s.muted} accessibilityRole="link" onPress={() => Linking.openURL('https://www.geonames.org')}>Населени места: GeoNames, CC BY 4.0 · райони на Пловдив и Варна: © OpenStreetMap</Text>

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
    <Text style={s.muted}>Виждат се само от теб и екипа на приложението, за проверка. Приложението не ги показва на купувачи: ти решаваш какво да споделиш в чата.</Text>
    {input('Точен адрес', 'address')}
    {input('Телефон', 'phone', { keyboardType: 'phone-pad', autoComplete: 'tel' })}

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
  listing: { padding: 12, borderRadius: 8, backgroundColor: c.white, borderWidth: 1, borderColor: c.border, gap: 6 },
  listingTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: 6 },
  noPhoto: { backgroundColor: c.sage },
  warn: { color: '#A33A2B' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  action: { minHeight: 44, justifyContent: 'center' },
  danger: { fontSize: 16, color: '#A33A2B', fontFamily: font.bold },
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
  secondary: { minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: c.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  secondaryText: { fontSize: 15, color: c.green, fontFamily: font.bold },
  primary: { minHeight: 52, borderRadius: 8, backgroundColor: c.orange, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  primaryText: { fontSize: 16, color: c.ink, fontFamily: font.bold },
});
