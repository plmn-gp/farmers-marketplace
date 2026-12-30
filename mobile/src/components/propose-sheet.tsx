// The seller's proposal for a different quantity, price or time. Only the buyer can accept it.
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authMessage } from '../lib/auth';
import { priceCents } from '../lib/listing';
import { proposeChange, type RequestRow } from '../lib/use-requests';
import { color as c, font, text } from '../theme';
import { Pressable } from './touch';
import { Button, SubHeader } from './ui';

export function ProposeSheet({ request: r, close }: { request: RequestRow; close: () => void }) {
  const [lines, setLines] = useState(r.items.map((i) => ({
    id: i.id, title: i.title, unit: i.unit, quantity: String(i.quantity).replace('.', ','), price: (i.price_cents / 100).toFixed(2).replace('.', ','),
    keep: true, original: i,
  })));
  const [time, setTime] = useState(r.preferred_time ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    const changes = [];
    for (const l of lines) {
      const q = Number(l.quantity.replace(',', '.'));
      const cents = priceCents(l.price);
      if (l.keep && (!(q > 0) || cents === null)) { setError(`Провери количеството и цената на ${l.title}.`); return; }
      const quantity = !l.keep ? 0 : q !== l.original.quantity ? q : null;
      const priceChange = l.keep && cents !== l.original.price_cents ? cents : null;
      changes.push({ itemId: l.id, quantity, priceCents: priceChange });
    }
    const newTime = time.trim() && time.trim() !== (r.preferred_time ?? '') ? time.trim() : null;
    if (!changes.some((x) => x.quantity !== null || x.priceCents !== null) && !newTime) { setError('Промени поне едно нещо.'); return; }
    if (lines.every((l) => !l.keep)) { setError('Ако нямаш нито един продукт, откажи заявката.'); return; }
    setBusy(true); setError('');
    const { error: failed } = await proposeChange(r.id, changes, newTime);
    setBusy(false);
    if (failed) { setError(authMessage(failed)); return; }
    close();
  }
  const set = (id: string, patch: object) => setLines((all) => all.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  return <Modal animationType="slide" onRequestClose={close}>
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SubHeader title="Предложи промяна" close back={close}/>
        <View style={s.rule}/>
        <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
          <Text style={text.secondary}>Купувачът ще трябва да приеме промяната. Ако я откаже, заявката остава както е изпратена.</Text>
          {lines.map((l) => <View key={l.id} style={s.line}>
            <View style={s.rowTop}><Text style={[text.producer, { flex: 1 }, !l.keep && s.struck]}>{l.title}</Text>
              <Pressable accessibilityRole="button" style={s.action} onPress={() => set(l.id, { keep: !l.keep })}>
                <Text style={l.keep ? text.danger : text.link}>{l.keep ? 'Нямам го' : 'Върни'}</Text></Pressable></View>
            {l.keep && <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, gap: 4 }}><Text style={text.strong}>Количество ({l.unit})</Text>
                <TextInput value={l.quantity} onChangeText={(v) => set(l.id, { quantity: v })} style={s.input} keyboardType="decimal-pad" accessibilityLabel={`Количество ${l.title}`}/></View>
              <View style={{ flex: 1, gap: 4 }}><Text style={text.strong}>Цена (€/{l.unit})</Text>
                <TextInput value={l.price} onChangeText={(v) => set(l.id, { price: v })} style={s.input} keyboardType="decimal-pad" accessibilityLabel={`Цена ${l.title}`}/></View>
            </View>}
          </View>)}
          <Text style={text.strong}>Време</Text>
          <TextInput value={time} onChangeText={setTime} style={s.input} maxLength={120} placeholder="напр. неделя след 10" placeholderTextColor={c.muted} accessibilityLabel="Време"/>
          {!!error && <Text style={text.error}>{error}</Text>}
        </ScrollView>
        <Button label="Изпрати предложението" busy={busy} onPress={submit} style={s.bottom}/>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.cream },
  wrap: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  rule: { height: 1, backgroundColor: c.border },
  gap: { gap: 10, padding: 16 },
  line: { gap: 8, paddingBottom: 14, borderBottomWidth: 1, borderColor: c.border },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { minHeight: 48, justifyContent: 'center' },
  bottom: { marginHorizontal: 16, marginVertical: 12 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
  struck: { textDecorationLine: 'line-through', color: c.muted },
});
