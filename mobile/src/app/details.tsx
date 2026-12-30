// Моите данни: the farm's saved address and phone, seen by the farm and the team only, and whether it delivers.
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SignIn } from '../components/account';
import { Band, Button, Empty, Page } from '../components/ui';
import { authMessage } from '../lib/auth';
import { contactProblem } from '../lib/seller';
import { supabase } from '../lib/supabase';
import { useMyFarms, type MyFarm } from '../lib/use-farms';
import { useSession } from '../lib/use-session';
import { color as c, font, text } from '../theme';

export default function DetailsScreen() {
  const { session, ready } = useSession();
  const { farms } = useMyFarms(session?.user.id);
  return <Page title="Моите данни">
    {!ready || (session && !farms) ? <ActivityIndicator color={c.green} style={{ marginTop: 40 }}/>
      : !session ? <SignIn title="Влез, за да видиш данните си" body="Адресът и телефонът са скрити от купувачите."/>
      : !farms!.length ? <Empty title="Още нямаш ферма" action="Започни да продаваш" onPress={() => router.push('/add')}/>
      : <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={s.intro}>Нужни са на екипа, за да провери фермата. Купувачите не ги виждат: ти решаваш какво да изпратиш в чата.</Text>
          {farms!.map((f, i) => <View key={f.id}>{i > 0 && <Band/>}<FarmDetails farm={f}/></View>)}
        </ScrollView>
      </KeyboardAvoidingView>}
  </Page>;
}

function FarmDetails({ farm }: { farm: MyFarm }) {
  const [form, setForm] = useState<{ address: string; phone: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [delivery, setDelivery] = useState(farm.offers_delivery);
  const [savedDelivery, setSavedDelivery] = useState(farm.offers_delivery);
  useEffect(() => {
    let cancelled = false;
    supabase!.from('farm_private').select('exact_address,phone').eq('farm_id', farm.id).maybeSingle().then(({ data, error: failed }) => {
      if (cancelled) return;
      // Never offer an empty form over details that merely failed to load.
      if (failed) { setError(authMessage(failed)); return; }
      setForm({ address: data?.exact_address ?? '', phone: data?.phone ?? '' });
    });
    return () => { cancelled = true; };
  }, [farm.id]);
  const change = (patch: Partial<{ address: string; phone: string }>) => { setForm((f) => f && { ...f, ...patch }); setDone(false); setError(''); };
  async function save() {
    if (!form) return;
    const problem = contactProblem(form.address, form.phone);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    if (delivery !== savedDelivery) {
      const { error: refused } = await supabase!.from('farms').update({ offers_delivery: delivery }).eq('id', farm.id);
      if (refused) { setBusy(false); setError(authMessage(refused)); return; }
      setSavedDelivery(delivery);
    }
    const { error: failed } = await supabase!.from('farm_private')
      .upsert({ farm_id: farm.id, exact_address: form.address.trim(), phone: form.phone.trim() }, { onConflict: 'farm_id' });
    setBusy(false);
    if (failed) { setError(authMessage(failed)); return; }
    supabase!.functions.invoke('check-address', { body: { farm_id: farm.id } }).catch(() => {});
    setDone(true);
  }
  return <View style={s.farm}>
    <Text accessibilityRole="header" style={text.producer}>{farm.name}</Text>
    {form ? <>
      <Text style={text.strong}>Точен адрес</Text>
      <TextInput value={form.address} onChangeText={(address) => change({ address })} style={s.input} maxLength={300} accessibilityLabel={`Точен адрес, ${farm.name}`} editable={!busy}/>
      <Text style={text.strong}>Телефон</Text>
      <TextInput value={form.phone} onChangeText={(phone) => change({ phone })} style={s.input} keyboardType="phone-pad" autoComplete="tel" accessibilityLabel={`Телефон, ${farm.name}`} editable={!busy}/>
      <View style={s.delivery}>
        <View style={{ flex: 1 }}><Text style={text.strong}>Доставка по договаряне</Text>
          <Text style={text.caption}>Това купувачите го виждат. Подробностите уточнявате в чата.</Text></View>
        <Switch value={delivery} onValueChange={(on) => { setDelivery(on); setDone(false); }} disabled={busy} trackColor={{ true: c.green, false: '#A7AC9E' }}
          accessibilityLabel={`Доставка по договаряне, ${farm.name}`}/>
      </View>
    </> : !error && <ActivityIndicator color={c.green}/>}
    {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
    {done && <Text style={text.secondary} accessibilityLiveRegion="polite">Запазено.</Text>}
    {form && <Button label="Запази" busy={busy} onPress={save} style={{ marginTop: 6 }}/>}
  </View>;
}

const s = StyleSheet.create({
  intro: { ...text.secondary, paddingHorizontal: 16, paddingTop: 16 },
  farm: { gap: 8, padding: 16 },
  delivery: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
});
