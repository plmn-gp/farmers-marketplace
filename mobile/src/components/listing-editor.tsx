// New or edited listing in three steps: what, price, availability and review.
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { requireOptionalNativeModule } from 'expo';
import { Pressable } from './touch';
import { CategoryDrawing, shortCategory } from './drawings';
import { Camera, X } from './icons';
import { Button, SubHeader } from './ui';
import { authMessage } from '../lib/auth';
import { money } from '../lib/catalogue';
import {
  availabilityNames, base64Bytes, categoryNames, emptyListing, listingProblem, MAX_PHOTOS, photoPath, photoProblem,
  priceCents, quantityValue, unitChoices, type Availability, type ListingForm,
} from '../lib/listing';
import { supabase } from '../lib/supabase';
import { color as c, font, text } from '../theme';

export type Photo = { uri: string; path?: string; base64?: string | null; mime: string };
export type EditableListing = { id: string; form: ListingForm; photos: Photo[] };

const steps = 3;

export function ListingEditor({ farmId, listing, close, saved }:
  { farmId: string; listing?: EditableListing; close: () => void; saved: () => void }) {
  const [form, setForm] = useState<ListingForm>(listing?.form ?? emptyListing);
  const [photos, setPhotos] = useState<Photo[]>(listing?.photos ?? []);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // What the server already has. If a photo fails after the listing is saved, trying again must continue it, not add a second one.
  const stored = useRef({ id: listing?.id, paths: (listing?.photos ?? []).map((p) => p.path!) });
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
    const problem = photoProblem(photos.length, !listing) ?? listingProblem(form, step);
    if (problem) { setError(problem); return; }
    setStep((s) => s + 1);
  }

  async function save() {
    const problem = photoProblem(photos.length, !listing) ?? listingProblem(form, 2);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    const { data: category } = await supabase!.from('categories').select('id').eq('name_bg', form.category).single();
    const row = {
      farm_id: farmId, category_id: category?.id, title: form.title.trim(), description: form.description.trim(),
      price_cents: priceCents(form.price), unit: form.unit.trim(), min_quantity: quantityValue(form.minimum),
      wholesale: form.wholesale, availability: form.availability, offers_delivery: form.delivery,
    };
    const result = stored.current.id
      ? await supabase!.from('listings').update(row).eq('id', stored.current.id).select('id').single()
      : await supabase!.from('listings').insert(row).select('id').single();
    if (result.error || !result.data) { setBusy(false); setError(authMessage(result.error)); return; }
    const id = result.data.id as string;
    stored.current.id = id;
    try {
      // Removed photos go from the table and the bucket; kept ones keep their files.
      const removed = stored.current.paths.filter((path) => !photos.some((p) => p.path === path));
      if (removed.length) {
        await supabase!.from('listing_photos').delete().eq('listing_id', id).in('storage_path', removed);
        await supabase!.storage.from('listing-photos').remove(removed);
        stored.current.paths = stored.current.paths.filter((path) => !removed.includes(path));
      }
      for (const [i, p] of photos.entries()) {
        if (p.path) { await supabase!.from('listing_photos').update({ sort: i }).eq('listing_id', id).eq('storage_path', p.path); continue; }
        const path = photoPath(farmId, id, i, p.mime);
        const body = p.base64 ? base64Bytes(p.base64) : await (await fetch(p.uri)).arrayBuffer();
        const upload = await supabase!.storage.from('listing-photos').upload(path, body, { contentType: p.mime });
        if (upload.error) throw upload.error;
        const insert = await supabase!.from('listing_photos').insert({ listing_id: id, storage_path: path, sort: i });
        if (insert.error) throw insert.error;
        stored.current.paths.push(path);
        setPhotos((all) => all.map((x) => (x.uri === p.uri ? { ...x, path } : x)));
      }
    } catch {
      setBusy(false);
      setError('Обявата е запазена, но някоя снимка не се качи. Опитай пак.');
      return;
    }
    setBusy(false); saved();
  }

  const field = (label: string, key: 'title' | 'description' | 'price' | 'minimum' | 'unit', extra: object = {}) =>
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput value={form[key]} onChangeText={(v) => set(key, v)} style={s.input} placeholderTextColor={c.muted}
        accessibilityLabel={label} editable={!busy} {...extra}/>
    </View>;
  const chips = <T extends string>(values: readonly T[], current: string, pick: (v: T) => void, names?: Record<string, string>) =>
    <View style={s.chips}>{values.map((v) => <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: current === v }}
      style={[s.chip, current === v && s.on]} onPress={() => pick(v)}><Text style={current === v ? text.link : text.body}>{names?.[v] ?? v}</Text></Pressable>)}</View>;
  const toggle = (label: string, key: 'wholesale' | 'delivery') =>
    <View style={s.toggle}><Text style={[text.body, { flex: 1 }]}>{label}</Text>
      <Switch value={form[key]} onValueChange={(v) => set(key, v)} trackColor={{ true: c.green, false: '#A7AC9E' }} accessibilityLabel={label}/></View>;

  const cents = priceCents(form.price);
  return <SafeAreaView style={s.screen}>
    <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SubHeader title={listing ? 'Редакция на обява' : 'Нова обява'} close back={close} right={<Text style={s.count}>Стъпка {step + 1} от {steps}</Text>}/>
        <View style={s.bar}>{Array.from({ length: steps }, (_, i) => <View key={i} style={[s.barPart, i <= step && s.barOn]}/>)}</View>
        <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
          {step === 0 && <>
            <Text style={s.label}>Снимка</Text>
            <View style={s.photos}>
              {photos.map((p, i) => <View key={p.uri} style={s.photo}>
                <Image source={{ uri: p.uri }} style={s.picture} accessibilityLabel={`Снимка ${i + 1}`}/>
                <Pressable accessibilityLabel={`Махни снимка ${i + 1}`} accessibilityRole="button" style={s.remove}
                  onPress={() => setPhotos((all) => all.filter((x) => x !== p))}><View style={s.removeFace}><X size={16} color={c.white}/></View></Pressable>
              </View>)}
              {photos.length < MAX_PHOTOS && <Pressable accessibilityRole="button" style={[s.photo, s.add]} onPress={addPhoto}>
                <Camera size={26} color={c.green}/><Text style={[text.link, { textAlign: 'center' }]}>{photos.length ? 'Добави още' : 'Добави снимка'}</Text></Pressable>}
            </View>
            <Text style={text.caption}>{listing ? 'Първата се вижда на пазара.' : 'Поне една. Първата се вижда на пазара.'} До {MAX_PHOTOS} снимки.</Text>
            {field('Какво продаваш', 'title', { placeholder: 'напр. Домати розови', maxLength: 80 })}
            <Text style={s.label}>Категория</Text>
            <View style={s.categories} accessibilityRole="radiogroup">{categoryNames.map((name) => {
              const on = form.category === name;
              return <Pressable key={name} accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{ checked: on }} style={[s.category, on && s.categoryOn]}
                onPress={() => set('category', name)}>
                <CategoryDrawing category={name} size={34}/>
                <Text style={[s.categoryText, on && { color: c.green, fontFamily: font.title }]}>{shortCategory(name)}</Text>
              </Pressable>;
            })}</View>
            {field('Описание (по желание)', 'description', { multiline: true, style: [s.input, s.multiline], placeholder: 'Сорт, вкус, как е отгледано' })}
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
                <Text style={text.producer}>{form.title.trim()}</Text>
                <Text style={text.body}>{cents ? money(cents) : ''}/{form.unit}, от {form.minimum} {form.unit}</Text>
                <Text style={text.secondary}>{form.category}, {form.wholesale ? 'на едро' : 'на дребно'}, {availabilityNames[form.availability].toLowerCase()}</Text>
              </View>
            </View>
            <Text style={text.secondary}>Купувачите виждат обявата 30 дни. Всяка редакция или „Потвърди“ я подновява.</Text>
          </>}
          {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
        </ScrollView>
        <View style={s.actions}>
          {step > 0 && <Button tone="plain" label="Назад" disabled={busy} onPress={() => { setError(''); setStep(step - 1); }}/>}
          <Button style={{ flex: 1 }} busy={busy} onPress={step < steps - 1 ? next : save} label={step < steps - 1 ? 'Напред' : listing ? 'Запази' : 'Публикувай'}/>
        </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.cream },
  wrap: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  count: { ...text.secondary, paddingRight: 12 },
  bar: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, marginBottom: 6 },
  barPart: { flex: 1, height: 4, borderRadius: 2, backgroundColor: c.border },
  barOn: { backgroundColor: c.green },
  gap: { gap: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24 },
  label: { ...text.strong, marginTop: 8 },
  field: { gap: 8 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
  multiline: { minHeight: 76, paddingTop: 13, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.white, justifyContent: 'center' },
  on: { backgroundColor: c.sage, borderColor: c.green },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 112, height: 112, borderRadius: 8, overflow: 'hidden', backgroundColor: c.white },
  picture: { width: '100%', height: '100%' },
  add: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.green, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 4 },
  remove: { position: 'absolute', top: 0, right: 0, width: 48, height: 48, alignItems: 'flex-end', padding: 5 },
  removeFace: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  category: { flexGrow: 1, flexBasis: 78, minHeight: 90, alignItems: 'center', gap: 5, paddingTop: 11, paddingBottom: 8, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white },
  categoryOn: { borderWidth: 2, borderColor: c.green, paddingTop: 10, paddingBottom: 7 },
  categoryText: { ...text.small, lineHeight: 16, textAlign: 'center' },
  review: { flexDirection: 'row', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border, alignItems: 'center' },
  thumb: { width: 72, height: 72, borderRadius: 8 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderColor: c.border },
});
