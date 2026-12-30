// The team's screen: farms waiting for approval, with their private address and phone to check.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from './touch';
import { authMessage } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { useTeam, type Report } from '../lib/use-team';
import { color as c, font, text } from '../theme';
import { Band, Button } from './ui';

const targetNames: Record<string, string> = { farm: 'Ферма', listing: 'Обява', request: 'Заявка и чат', message: 'Съобщение', profile: 'Човек' };
const checkNames: Record<string, string> = { found: 'Google намира адреса', not_found: 'Google не намира адреса', unclear: 'Неясен адрес' };

export function TeamPanel() {
  const { farms, reports, reload } = useTeam();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ id: string; name: string; settlement: string; hidden_at: string | null }[]>([]);
  const [confirm, setConfirm] = useState<string | null>(null);
  async function search(text: string) {
    setQuery(text);
    if (text.trim().length < 2) { setFound([]); return; }
    const { data } = await supabase!.from('farms').select('id,name,settlement,hidden_at')
      .not('approved_at', 'is', null).ilike('name', `%${text.trim()}%`).order('name').limit(20);
    setFound(data ?? []);
  }
  async function hide(id: string, hidden: boolean) {
    if (!hidden && confirm !== id) { setConfirm(id); return; }
    setConfirm(null); setError('');
    const { error: failed } = await supabase!.rpc('hide_farm', { fid: id, hide: !hidden });
    if (failed) { setError(authMessage(failed)); return; }
    search(query);
  }
  async function openTarget(r: Report) {
    let farmId = r.target_id;
    if (r.target_type === 'listing') {
      const { data } = await supabase!.from('listings').select('farm_id').eq('id', r.target_id).maybeSingle();
      if (!data) { setError('Обявата вече я няма.'); return; }
      farmId = data.farm_id;
    }
    const { data: farm } = await supabase!.from('farms').select('id,name,settlement,hidden_at').eq('id', farmId).maybeSingle();
    if (!farm) { setError('Фермата вече я няма.'); return; }
    setQuery(farm.name); setFound([farm]);
  }
  async function recheck(id: string) {
    setError('');
    const { error: failed } = await supabase!.functions.invoke('check-address', { body: { farm_id: id } });
    if (failed) setError('Автоматичната проверка не успя. Опитай пак по-късно.'); else reload();
  }
  async function decide(id: string, approve: boolean) {
    setError('');
    const { error: failed } = await supabase!.rpc('approve_farm', { fid: id, approve });
    if (failed) setError(authMessage(failed)); else reload();
  }
  return <View style={s.panel}>
    <Text accessibilityRole="header" style={s.heading}>Ферми за проверка</Text>
    {!farms.length && <Text style={[text.secondary, s.pad]}>Няма чакащи ферми.</Text>}
    {farms.map((f) => <View key={f.id} style={s.card}>
      <Text style={text.strong}>{f.name}, {f.settlement}</Text>
      {!!f.approved_at && <Text style={text.secondary}>Одобрена ферма смени адреса или телефона си. Видима е, докато я провериш.</Text>}
      <Text style={text.body}>{f.private?.exact_address ?? 'Без адрес'}, {f.private?.phone ?? 'без телефон'}</Text>
      <Text style={text.secondary}>{f.address_check ? checkNames[f.address_check] : 'Адресът още не е проверен автоматично'}</Text>
      <Text style={text.secondary}>Проверката показва само дали адресът съществува, не че продавачът е там.</Text>
      <View style={s.row}>
        <Button label="Одобри" onPress={() => decide(f.id, true)}/>
        <Pressable accessibilityRole="button" style={s.hide} onPress={() => recheck(f.id)}><Text style={text.link}>Провери адреса отново</Text></Pressable>
        {!!f.approved_at && <Pressable accessibilityRole="button" style={s.hide} onPress={() => decide(f.id, false)}><Text style={text.danger}>Скрий</Text></Pressable>}
      </View>
    </View>)}
    <Band/>
    <Text accessibilityRole="header" style={s.heading}>Сигнали</Text>
    {!reports.length && <Text style={[text.secondary, s.pad]}>Няма сигнали.</Text>}
    {reports.map((r) => <View key={r.id} style={s.card}>
      <Text style={text.strong}>{targetNames[r.target_type] ?? r.target_type}, {new Date(r.created_at).toLocaleString('bg-BG')}</Text>
      <Text style={text.body}>{r.reason}</Text>
      <Text style={text.secondary} selectable>{r.target_id}</Text>
      {(r.target_type === 'farm' || r.target_type === 'listing') && <Pressable accessibilityRole="button" style={s.hide} onPress={() => openTarget(r)}>
        <Text style={text.danger}>Намери фермата, за да я скриеш</Text></Pressable>}
    </View>)}
    <Band/>
    <Text accessibilityRole="header" style={s.heading}>Скрий ферма</Text>
    <TextInput value={query} onChangeText={search} style={s.input} placeholder="Име на фермата" accessibilityLabel="Търси ферма по име"/>
    {found.map((f) => <View key={f.id} style={s.card}>
      <Text style={text.strong}>{f.name}, {f.settlement}</Text>
      <Text style={text.secondary}>{f.hidden_at ? 'Скрита: не се вижда от купувачите' : 'Видима'}</Text>
      <Button tone={f.hidden_at ? 'primary' : 'danger'} style={s.start} onPress={() => hide(f.id, !!f.hidden_at)}
        label={f.hidden_at ? 'Покажи отново' : confirm === f.id ? 'Потвърди: скрий веднага' : 'Скрий'}/>
    </View>)}
    {!!error && <Text style={[text.error, s.pad]} accessibilityLiveRegion="polite">{error}</Text>}
  </View>;
}

const s = StyleSheet.create({
  panel: { gap: 10, paddingBottom: 32 },
  heading: { ...text.producer, paddingHorizontal: 16, paddingTop: 10 },
  pad: { paddingHorizontal: 16 },
  start: { alignSelf: 'flex-start' },
  input: { minHeight: 50, marginHorizontal: 16, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
  card: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderColor: c.border, gap: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  hide: { minHeight: 48, justifyContent: 'center' },
});
