// Профил: rows that open their own screens, then leaving and deleting the account.
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { authMessage } from '../lib/auth';
import { listingsText } from '../lib/listing';
import { useMarketplace } from '../lib/market-context';
import { supabase } from '../lib/supabase';
import { farmNote, useMyFarms } from '../lib/use-farms';
import { useSession } from '../lib/use-session';
import { useTeam } from '../lib/use-team';
import { color as c, text } from '../theme';
import { AuthDialog } from './account';
import { ChevronRight, Heart, List, LogOut, MapPin, ShieldCheck } from './icons';
import { Pressable } from './touch';
import { Band, Button } from './ui';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Row({ icon, title, note, href }: { icon: ReactNode; title: string; note?: string; href: Href }) {
  return <Pressable accessibilityRole="button" style={s.row} onPress={() => router.push(href)}>
    <View style={s.icon}>{icon}</View>
    <View style={s.copy}><Text style={text.strong}>{title}</Text>{!!note && <Text style={text.secondary}>{note}</Text>}</View>
    <ChevronRight size={20} color={c.ink}/>
  </Pressable>;
}

export function ProfileTab() {
  const { session, ready, available } = useSession();
  const { saved, liked } = useMarketplace();
  const { farms } = useMyFarms(session?.user.id);
  const { team, farms: waiting, reports } = useTeam();
  const listings = useListingsText(farms?.map((f) => f.id).join(',') ?? '');
  const [auth, setAuth] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const user = session?.user;

  async function signOut() {
    setBusy(true);
    await supabase!.auth.signOut();
    setBusy(false);
  }
  async function deleteAccount() {
    setBusy(true); setError('');
    const { error: failed } = await supabase!.rpc('delete_my_account');
    if (failed) { setError(authMessage(failed)); setBusy(false); return; }
    await supabase!.auth.signOut({ scope: 'local' });
    setBusy(false); setConfirm(false);
  }

  const favourites = <Row icon={<Heart size={22} color={c.green}/>} title="Любими" href="/favourites"
    note={saved.length + liked.length ? `${plural(saved.length, 'производител', 'производители')}, ${plural(liked.length, 'продукт', 'продукта')}` : 'Запази производител или продукт със сърцето'}/>;
  if (!user) return <ScrollView>
    <View style={s.head}><Text accessibilityRole="header" style={text.screen}>Профил</Text>
      {!ready ? <ActivityIndicator color={c.green}/> : available && <>
        <Text style={text.body}>Влез, за да пращаш заявки и да продаваш продукцията си.</Text>
        <Button label="Вход или регистрация" onPress={() => setAuth(true)} style={{ marginTop: 10 }}/></>}
    </View>
    <View style={s.rule}/>
    {favourites}
    {auth && <AuthDialog close={() => setAuth(false)}/>}
  </ScrollView>;

  const name = (user.user_metadata?.full_name as string | undefined) || user.email;
  return <ScrollView>
    <View style={s.head}>
      <Text accessibilityRole="header" style={text.screen}>{name}</Text>
      {farms?.map((f) => <Text key={f.id} style={text.body}>{f.name}, {f.settlement}</Text>)}
      <Text style={text.secondary}>{user.email}</Text>
    </View>
    <View style={s.rule}/>
    {farms && (farms.length ? <>
      <Row icon={<List size={22} color={c.green}/>} title="Моите обяви" note={[listings, farms.some(farmNote) ? 'виж бележката за фермата' : ''].filter(Boolean).join(', ')} href="/listings"/>
      <Row icon={<MapPin size={22} color={c.green}/>} title="Моите данни" note="Адрес и телефон, скрити от купувачите" href="/details"/>
    </> : <Row icon={<List size={22} color={c.green}/>} title="Започни да продаваш" note="Добави фермата и първата си обява" href="/add"/>)}
    {favourites}
    {team && <><Band/><Row icon={<ShieldCheck size={22} color={c.green}/>} title="Екип" href="/team"
      note={`${waiting.length} за проверка, ${plural(reports.length, 'сигнал', 'сигнала')}. Вижда го само екипът.`}/></>}
    <Band/>
    <Pressable accessibilityRole="button" style={s.row} disabled={busy} onPress={signOut}>
      <View style={s.icon}><LogOut size={22} color={c.green}/></View><Text style={text.strong}>Изход</Text></Pressable>
    {!confirm ? <Pressable accessibilityRole="button" style={s.delete} onPress={() => setConfirm(true)}><Text style={text.danger}>Изтрий профила</Text></Pressable>
      : <View style={s.confirm}>
        <Text style={text.body}>Профилът, заявките и фермите, на които си единствен собственик, ще бъдат изтрити завинаги.</Text>
        {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
        <View style={s.buttons}>
          <Button tone="plain" label="Откажи" style={{ flexGrow: 1 }} onPress={() => setConfirm(false)}/>
          <Button label="Изтрий завинаги" busy={busy} style={{ flexGrow: 1, backgroundColor: c.danger }} onPress={deleteAccount}/>
        </View>
      </View>}
  </ScrollView>;
}

// "3 активни, 1 за потвърждаване" across the person's farms.
function useListingsText(farmIds: string) {
  const [result, setResult] = useState<{ farmIds: string; text: string } | null>(null);
  useEffect(() => {
    if (!supabase || !farmIds) return;
    let cancelled = false;
    supabase.from('listings').select('availability,confirmed_at').in('farm_id', farmIds.split(',')).then(({ data }) => {
      if (!cancelled && data) setResult({ farmIds, text: listingsText(data, Date.now()) });
    });
    return () => { cancelled = true; };
  }, [farmIds]);
  return result?.farmIds === farmIds ? result.text : '';
}

const s = StyleSheet.create({
  head: { gap: 4, paddingHorizontal: 16, paddingTop: 22, paddingBottom: 18 },
  rule: { height: 1, backgroundColor: c.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderColor: c.border },
  icon: { width: 24, alignItems: 'center' },
  copy: { flex: 1, gap: 1 },
  delete: { minHeight: 54, justifyContent: 'center', paddingHorizontal: 16 },
  confirm: { gap: 12, padding: 16 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
