// Кошница: products grouped by producer. Every producer gets a separate request.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AuthDialog } from '../components/account';
import { ProductPhoto } from '../components/photo';
import { Pressable } from '../components/touch';
import { Band, Button, Empty, Page, Stepper } from '../components/ui';
import { authMessage } from '../lib/auth';
import { basket, basketSummary, useBasket, type BasketEntry } from '../lib/basket';
import { money, quantity, saleText } from '../lib/catalogue';
import { fulfilmentNames, fulfilmentsFor, MAX_NOTE, requestProblem, splitBasket, type Fulfilment, type RequestForm } from '../lib/requests';
import { supabase } from '../lib/supabase';
import { sendRequest } from '../lib/use-requests';
import { useSession } from '../lib/use-session';
import { color as c, font, text } from '../theme';

const emptyForm: RequestForm = { fulfilment: 'pickup', time: '', note: '' };

export default function BasketScreen() {
  const entries = useBasket();
  // Kept here so that sending one request never clears what is typed for another producer.
  const [forms, setForms] = useState<Record<string, RequestForm>>({});
  const parts = splitBasket(entries.map((e) => ({ listingId: e.listing.id, farmId: e.listing.seller.id, quantity: e.quantity })));
  return <Page title="Кошница">
    {!parts.length ? <Empty title="Кошницата е празна" body="Избери продукти от пазара и ги изпрати като заявка до производителя." action="Разгледай пазара" onPress={() => router.dismissTo('/')}/>
      : <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          {parts.length > 1 && <Text style={s.several}>Продуктите са от {parts.length} ферми, затова ще изпратиш отделна заявка до всяка.</Text>}
          {parts.map((part, i) => <View key={part.farmId}>
            {i > 0 && <Band/>}
            <Part entries={entries.filter((e) => e.listing.seller.id === part.farmId)} form={forms[part.farmId] ?? emptyForm}
              change={(patch) => setForms((all) => ({ ...all, [part.farmId]: { ...(all[part.farmId] ?? emptyForm), ...patch } }))}/>
            {parts.length > 1 && <Send entries={entries.filter((e) => e.listing.seller.id === part.farmId)} form={forms[part.farmId] ?? emptyForm}/>}
          </View>)}
        </ScrollView>
        {parts.length === 1 && <View style={s.docked}><Send key={parts[0].farmId} entries={entries} form={forms[parts[0].farmId] ?? emptyForm}/></View>}
      </KeyboardAvoidingView>}
  </Page>;
}

function Part({ entries, form, change }: { entries: BasketEntry[]; form: RequestForm; change: (patch: Partial<RequestForm>) => void }) {
  const farm = entries[0].listing.seller;
  const [ways, setWays] = useState<Fulfilment[]>(() => fulfilmentsFor(farm));
  const chosen = ways.includes(form.fulfilment) ? form.fulfilment : ways[0];
  // The farm may have changed how it hands over produce since the catalogue was loaded.
  useEffect(() => {
    supabase?.from('farms').select('offers_pickup,offers_delivery,market_note').eq('id', farm.id).single()
      .then(({ data }) => { if (data) setWays(fulfilmentsFor(data)); });
  }, [farm.id]);
  useEffect(() => { if (chosen !== form.fulfilment) change({ fulfilment: chosen }); }, [chosen, form.fulfilment, change]);
  return <>
    <View style={s.block}>
      <Text accessibilityRole="header" style={text.producer}>{farm.name}</Text>
      {entries.map(({ listing: p, quantity: n }) => <View key={p.id} style={s.line}>
        <ProductPhoto item={p} style={s.thumb}/>
        <View style={{ flex: 1, gap: 6 }}>
          <View><Text style={text.strong}>{p.name}</Text><Text style={text.caption}>{saleText(p)}</Text></View>
          <View style={s.amounts}>
            <Stepper name={p.name} value={quantity(p, n)}
              less={() => (n - 1 < p.minimum ? basket.remove([p.id]) : basket.setQuantity(p.id, n - 1))} more={() => basket.setQuantity(p.id, n + 1)}/>
            <Text style={text.strong}>{money(p.cents * n)}</Text>
          </View>
        </View>
      </View>)}
    </View>
    <Band/>
    <View style={s.block}>
      <Text style={text.strong}>Как ще ги вземеш</Text>
      <View accessibilityRole="radiogroup">{ways.map((w) => <Pressable key={w} accessibilityRole="radio" accessibilityState={{ checked: chosen === w }} style={s.radio}
        onPress={() => change({ fulfilment: w })}>
        <View style={[s.ring, chosen === w && { borderColor: c.green }]}>{chosen === w && <View style={s.dot}/>}</View>
        <Text style={text.body}>{fulfilmentNames[w]}</Text></Pressable>)}</View>
      <Text style={text.strong}>Удобно време (по желание)</Text>
      <TextInput value={form.time} onChangeText={(time) => change({ time })} style={s.input} maxLength={120}
        placeholder="напр. събота сутрин" placeholderTextColor={c.muted} accessibilityLabel={`Удобно време, ${farm.name}`}/>
      <Text style={text.strong}>Съобщение (по желание)</Text>
      <TextInput value={form.note} onChangeText={(note) => change({ note })} style={[s.input, s.multiline]} multiline maxLength={MAX_NOTE}
        placeholderTextColor={c.muted} accessibilityLabel={`Съобщение до ${farm.name}`}/>
    </View>
  </>;
}

function Send({ entries, form }: { entries: BasketEntry[]; form: RequestForm }) {
  const { session, available } = useSession();
  const [auth, setAuth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    if (!available) { setError('Заявките изискват връзка със сървъра.'); return; }
    if (!session) { setAuth(true); return; }
    const problem = requestProblem(form);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    const { data, error: failed } = await sendRequest({
      items: entries.map((e) => ({ listingId: e.listing.id, quantity: e.quantity })), fulfilment: form.fulfilment, time: form.time, note: form.note,
    });
    setBusy(false);
    if (failed || !data) { setError(authMessage(failed)); return; }
    basket.remove(entries.map((e) => e.listing.id));
    router.replace({ pathname: '/request', params: { id: data as string } });
  }
  return <View style={s.send}>
    <Text style={text.caption}>Заявката не е задължаваща, докато не бъде приета. Цените се запазват при изпращане.{session ? '' : ' Преди да я изпратиш, ще влезеш в профила си.'}</Text>
    {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
    <Button label={`Изпрати заявка, ${money(basketSummary(entries).cents)}`} busy={busy} onPress={submit}/>
    {auth && <AuthDialog close={() => setAuth(false)}/>}
  </View>;
}

const s = StyleSheet.create({
  several: { ...text.secondary, paddingHorizontal: 16, paddingTop: 14 },
  block: { padding: 16, gap: 10 },
  line: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 84 },
  thumb: { width: 72, height: 72 },
  amounts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  radio: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: c.muted, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 13, height: 13, borderRadius: 7, backgroundColor: c.green },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
  multiline: { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' },
  docked: { borderTopWidth: 1, borderColor: c.border },
  send: { gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
});
