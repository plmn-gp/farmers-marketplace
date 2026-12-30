// New or edited listing in three steps: what, price, availability and review.
import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { requireOptionalNativeModule } from 'expo';
import { Pressable } from './touch';
import { X } from './icons';
import { authMessage } from '../lib/auth';
import { money } from '../lib/catalogue';
import {
  availabilityNames, base64Bytes, categoryNames, emptyListing, listingProblem, MAX_PHOTOS, photoPath,
  priceCents, quantityValue, unitChoices, type Availability, type ListingForm,
} from '../lib/listing';
import { supabase } from '../lib/supabase';
import { color as c, font } from '../theme';

export type Photo = { uri: string; path?: string; base64?: string | null; mime: string };
export type EditableListing = { id: string; form: ListingForm; photos: Photo[] };

const steps = ['Какво продаваш', 'Цена и количество', 'Наличност и преглед'];

export function ListingEditor({ farmId, listing, close, saved }:
  { farmId: string; listing?: EditableListing; close: () => void; saved: () => void }) {
  const [form, setForm] = useState<ListingForm>(listing?.form ?? emptyListing);
  const [photos, setPhotos] = useState<Photo[]>(listing?.photos ?? []);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ListingForm>(key: K, value: ListingForm[K]) => { setForm((f) => ({ ...f, [key]: value })); setError(''); };

  async function addPhoto() {
    setError('');
    if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExponentImagePicker')) {
      setError('Снимките изискват нова версия на приложението.'); return;
    }
    const Picker = await import('expo-image-picker');
    const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true, allowsEditing: true, aspect: [1, 1] });
    if (result.canceled) return;
    const a = result.assets[0];
    if ((a.fileSize ?? 0) > 5 * 1024 * 1024) { setError('Снимката е над 5 MB. Избери по-малка.'); return; }
    setPhotos((p) => [...p, { uri: a.uri, base64: a.base64, mime: a.mimeType ?? 'image/jpeg' }].slice(0, MAX_PHOTOS));
  }

  function next() {
    const problem = listingProblem(form, step);
    if (problem) { setError(problem); return; }
    setStep((s) => s + 1);
  }

  async function save() {
    const cents = priceCents(form.price);
    const problem = listingProblem(form, 2);
    if (problem || cents === null) { setError(problem ?? 'Въведи цена в евро, напр. 2,50.'); return; }
    setBusy(true); setError('');
    const { data: category, error: noCategory } = await supabase!.from('categories').select('id').eq('name_bg', form.category).single();
    if (!category) { setBusy(false); setError(authMessage(noCategory)); return; }
    const row = {
      farm_id: farmId, category_id: category.id, title: form.title.trim(), description: form.description.trim(),
      price_cents: cents, unit: form.unit.trim(), min_quantity: quantityValue(form.minimum),
      wholesale: form.wholesale, availability: form.availability, offers_delivery: form.delivery,
    };
    const result = listing
      ? await supabase!.from('listings').update(row).eq('id', listing.id).select('id').single()
      : await supabase!.from('listings').insert(row).select('id').single();
    if (result.error || !result.data) { setBusy(false); setError(authMessage(result.error)); return; }
    const id = result.data.id;
    try {
      // Removed photos go from the table and the bucket; kept ones keep their files.
      const removed = (listing?.photos ?? []).filter((old) => !photos.some((p) => p.path === old.path)).map((p) => p.path!);
      if (removed.length) {
        await supabase!.from('listing_photos').delete().eq('listing_id', id).in('storage_path', removed);
        await supabase!.storage.from('listing-photos').remove(removed);
      }
      for (const [i, p] of photos.entries()) {
        if (p.path) { await supabase!.from('listing_photos').update({ sort: i }).eq('listing_id', id).eq('storage_path', p.path); continue; }
        const path = photoPath(farmId, id, i, p.mime);
        const body = p.base64 ? base64Bytes(p.base64) : await (await fetch(p.uri)).arrayBuffer();
        const upload = await supabase!.storage.from('listing-photos').upload(path, body, { contentType: p.mime });
        if (upload.error) throw upload.error;
        const insert = await supabase!.from('listing_photos').insert({ listing_id: id, storage_path: path, sort: i });
        if (insert.error) throw insert.error;
      }
    } catch {
      setBusy(false); saved();
      setError('Обявата е запазена, но някоя снимка не се качи. Отвори обявата и опитай пак.');
      return;
    }
    setBusy(false); saved(); close();
  }

  const field = (label: string, key: 'title' | 'description' | 'price' | 'minimum' | 'unit', extra: object = {}) =>
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput value={form[key]} onChangeText={(v) => set(key, v)} style={s.input} placeholderTextColor={c.muted}
        accessibilityLabel={label} editable={!busy} {...extra}/>
    </View>;
  const chips = <T extends string>(values: readonly T[], current: string, pick: (v: T) => void, names?: Record<string, string>) =>
    <View style={s.chips}>{values.map((v) => <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: current === v }}
      style={[s.chip, current === v && s.on]} onPress={() => pick(v)}><Text style={current === v ? s.chosen : s.body}>{names?.[v] ?? v}</Text></Pressable>)}</View>;
  const toggle = (label: string, key: 'wholesale' | 'delivery') =>
    <View style={s.toggle}><Text style={[s.body, { flex: 1 }]}>{label}</Text>
      <Switch value={form[key]} onValueChange={(v) => set(key, v)} trackColor={{ true: c.green }} accessibilityLabel={label}/></View>;

  const cents = priceCents(form.price);
  return <Modal animationType="slide" onRequestClose={close}>
    <SafeAreaView style={s.screen}>
      <View style={s.wrap}>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Text style={s.muted}>Стъпка {step + 1} от 3</Text>
            <Text style={s.heading}>{steps[step]}</Text>
          </View>
          <Pressable accessibilityLabel="Затвори" accessibilityRole="button" style={s.icon} onPress={close}><X color={c.ink}/></Pressable>
        </View>
        <View style={s.bar}>{steps.map((_, i) => <View key={i} style={[s.barPart, i <= step && s.barOn]}/>)}</View>
        <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
          {step === 0 && <>
            {field('Продукт', 'title', { placeholder: 'напр. Домати розови', maxLength: 80 })}
            <Text style={s.label}>Категория</Text>
            {chips(categoryNames, form.category, (v) => set('category', v))}
            {field('Описание (по желание)', 'description', { multiline: true, style: [s.input, s.multiline], placeholder: 'Как е отгледано, сорт, вкус…' })}
            <Text style={s.label}>Снимки ({photos.length} от {MAX_PHOTOS})</Text>
            <View style={s.photos}>
              {photos.map((p, i) => <View key={p.uri} style={s.photo}>
                <Image source={{ uri: p.uri }} style={s.picture}/>
                <Pressable accessibilityLabel={`Махни снимка ${i + 1}`} accessibilityRole="button" style={s.remove}
                  onPress={() => setPhotos((all) => all.filter((x) => x !== p))}><X size={16} color={c.white}/></Pressable>
              </View>)}
              {photos.length < MAX_PHOTOS && <Pressable accessibilityRole="button" style={[s.photo, s.add]} onPress={addPhoto}>
                <Text style={s.chosen}>+ Снимка</Text></Pressable>}
            </View>
            <Text style={s.muted}>Първата снимка се показва в каталога.</Text>
          </>}
          {step === 1 && <>
            <Text style={s.label}>Мярка</Text>
            {chips(unitChoices, form.unit, (v) => set('unit', v))}
            {field('Друга мярка', 'unit', { maxLength: 20 })}
            {field(`Цена в евро за ${form.unit || 'мярка'}`, 'price', { keyboardType: 'decimal-pad', placeholder: 'напр. 2,50' })}
            {field(`Минимално количество (${form.unit || 'мярка'})`, 'minimum', { keyboardType: 'decimal-pad' })}
            {toggle('На едро (за търговци и ресторанти)', 'wholesale')}
          </>}
          {step === 2 && <>
            <Text style={s.label}>Наличност</Text>
            {chips(Object.keys(availabilityNames) as Availability[], form.availability, (v) => set('availability', v), availabilityNames)}
            {toggle('Предлагам доставка за този продукт', 'delivery')}
            <View style={s.review}>
              {!!photos[0] && <Image source={{ uri: photos[0].uri }} style={s.thumb}/>}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.name}>{form.title.trim()}</Text>
                <Text style={s.body}>{cents ? money(cents) : ''}/{form.unit} · от {form.minimum} {form.unit}</Text>
                <Text style={s.muted}>{form.category} · {form.wholesale ? 'на едро' : 'на дребно'} · {availabilityNames[form.availability]}</Text>
              </View>
            </View>
            <Text style={s.muted}>Купувачите виждат обявата 30 дни. Всяка редакция или „Потвърди“ я подновява.</Text>
          </>}
          {!!error && <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text>}
        </ScrollView>
        <View style={s.actions}>
          {step > 0 && <Pressable accessibilityRole="button" style={s.back} disabled={busy} onPress={() => { setError(''); setStep(step - 1); }}>
            <Text style={s.chosen}>Назад</Text></Pressable>}
          <Pressable accessibilityRole="button" style={[s.primary, busy && { opacity: 0.7 }]} disabled={busy} onPress={step < 2 ? next : save}>
            {busy ? <ActivityIndicator color={c.ink}/> : <Text style={s.primaryText}>{step < 2 ? 'Напред' : listing ? 'Запази' : 'Публикувай'}</Text>}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.cream },
  wrap: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 16 },
  head: { flexDirection: 'row', alignItems: 'center', paddingTop: 10 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', gap: 6, marginVertical: 10 },
  barPart: { flex: 1, height: 5, borderRadius: 3, backgroundColor: c.border },
  barOn: { backgroundColor: c.green },
  gap: { gap: 10, paddingBottom: 24 },
  heading: { fontSize: 24, fontFamily: font.title, color: c.ink },
  name: { fontFamily: font.title, fontSize: 18, color: c.ink },
  body: { fontSize: 16, lineHeight: 23, color: c.ink, fontFamily: font.regular },
  muted: { fontSize: 15, fontFamily: font.regular, color: c.muted },
  label: { fontSize: 15, fontFamily: font.bold, color: c.ink, marginTop: 6 },
  field: { gap: 4 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink },
  multiline: { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.white, justifyContent: 'center' },
  on: { backgroundColor: c.sage, borderColor: c.green },
  chosen: { fontSize: 16, color: c.green, fontFamily: font.bold },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: 96, height: 96, borderRadius: 8, overflow: 'hidden', backgroundColor: c.white },
  picture: { width: '100%', height: '100%' },
  add: { borderWidth: 1, borderStyle: 'dashed', borderColor: c.green, alignItems: 'center', justifyContent: 'center' },
  remove: { position: 'absolute', top: 4, right: 4, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  review: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 8, backgroundColor: c.white, borderWidth: 1, borderColor: c.border, alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: 6 },
  error: { fontSize: 15, color: '#A33A2B', fontFamily: font.medium },
  actions: { flexDirection: 'row', gap: 10, paddingVertical: 12 },
  back: { minHeight: 52, paddingHorizontal: 20, borderRadius: 8, borderWidth: 1, borderColor: c.green, alignItems: 'center', justifyContent: 'center' },
  primary: { flex: 1, minHeight: 52, borderRadius: 8, backgroundColor: c.orange, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 16, color: c.ink, fontFamily: font.bold },
});
