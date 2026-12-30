// For the team only: farms waiting for approval, with their private address and phone to check.
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from './touch';
import { authMessage } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { useSession } from '../lib/use-session';
import { color as c, font } from '../theme';

type Waiting = { id: string; name: string; settlement: string; region_code: string; address_check: string | null; approved_at: string | null;
  private: { exact_address: string | null; phone: string | null } | null };

type Report = { id: string; target_type: string; target_id: string; reason: string; created_at: string };
const targetNames: Record<string, string> = { farm: 'Ферма', listing: 'Обява', request: 'Заявка и чат', message: 'Съобщение', profile: 'Човек' };
const checkNames: Record<string, string> = { found: 'Google намира адреса', not_found: 'Google не намира адреса', unclear: 'Неясен адрес' };

export function TeamPanel() {
  const { session } = useSession();
  const [team, setTeam] = useState(false);
  const [farms, setFarms] = useState<Waiting[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ id: string; name: string; settlement: string; hidden_at: string | null }[]>([]);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!supabase || !session) return;
    let cancelled = false;
    (async () => {
      const { data: isTeam } = await supabase!.rpc('is_team_member');
      if (cancelled || !isTeam) return;
      const { data } = await supabase!.from('farms')
        .select('id,name,settlement,region_code,address_check,approved_at,private:farm_private(exact_address,phone)')
        .or('approved_at.is.null,review_requested_at.not.is.null').order('created_at');
      const { data: filed } = await supabase!.from('reports').select('id,target_type,target_id,reason,created_at')
        .order('created_at', { ascending: false }).limit(50);
      if (!cancelled) { setTeam(true); setFarms((data ?? []) as unknown as Waiting[]); setReports((filed ?? []) as Report[]); }
    })();
    return () => { cancelled = true; };
  }, [session, version]);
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
  if (!team) return null;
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
    <Text style={s.heading}>Екип · ферми за проверка</Text>
    {!farms.length && <Text style={s.muted}>Няма чакащи ферми.</Text>}
    {farms.map((f) => <View key={f.id} style={s.card}>
      <Text style={s.name}>{f.name} · {f.settlement}</Text>
      {!!f.approved_at && <Text style={s.muted}>Одобрена ферма смени адреса или телефона си. Видима е, докато я провериш.</Text>}
      <Text style={s.body}>{f.private?.exact_address ?? 'Без адрес'} · {f.private?.phone ?? 'без телефон'}</Text>
      <Text style={s.muted}>{f.address_check ? checkNames[f.address_check] : 'Адресът още не е проверен автоматично'}</Text>
      <Text style={s.muted}>Проверката показва само дали адресът съществува, не че продавачът е там.</Text>
      <View style={s.row}>
        <Pressable accessibilityRole="button" style={s.approve} onPress={() => decide(f.id, true)}><Text style={s.approveText}>Одобри</Text></Pressable>
        <Pressable accessibilityRole="button" style={s.hide} onPress={() => recheck(f.id)}><Text style={s.link}>Провери адреса отново</Text></Pressable>
        {!!f.approved_at && <Pressable accessibilityRole="button" style={s.hide} onPress={() => decide(f.id, false)}><Text style={s.error}>Скрий</Text></Pressable>}
      </View>
    </View>)}
    <Text style={s.heading}>Екип · сигнали</Text>
    {!reports.length && <Text style={s.muted}>Няма сигнали.</Text>}
    {reports.map((r) => <View key={r.id} style={s.card}>
      <Text style={s.name}>{targetNames[r.target_type] ?? r.target_type} · {new Date(r.created_at).toLocaleString('bg-BG')}</Text>
      <Text style={s.body}>{r.reason}</Text>
      <Text style={s.muted} selectable>{r.target_id}</Text>
      {(r.target_type === 'farm' || r.target_type === 'listing') && <Pressable accessibilityRole="button" style={s.hide} onPress={() => openTarget(r)}>
        <Text style={s.error}>Намери фермата, за да я скриеш</Text></Pressable>}
    </View>)}
    <Text style={s.heading}>Екип · скрий ферма</Text>
    <TextInput value={query} onChangeText={search} style={s.input} placeholder="Име на фермата" accessibilityLabel="Търси ферма по име"/>
    {found.map((f) => <View key={f.id} style={s.card}>
      <Text style={s.name}>{f.name} · {f.settlement}</Text>
      <Text style={s.muted}>{f.hidden_at ? 'Скрита: не се вижда от купувачите' : 'Видима'}</Text>
      <Pressable accessibilityRole="button" style={f.hidden_at ? s.approve : s.hide} onPress={() => hide(f.id, !!f.hidden_at)}>
        <Text style={f.hidden_at ? s.approveText : s.error}>
          {f.hidden_at ? 'Покажи отново' : confirm === f.id ? 'Потвърди: скрий веднага' : 'Скрий'}</Text>
      </Pressable>
    </View>)}
    {!!error && <Text style={s.error}>{error}</Text>}
  </View>;
}

const s = StyleSheet.create({
  panel: { gap: 10, paddingVertical: 12 },
  heading: { fontSize: 20, fontFamily: font.title, color: c.ink },
  name: { fontSize: 17, fontFamily: font.bold, color: c.ink },
  body: { fontSize: 15, fontFamily: font.regular, color: c.ink },
  muted: { fontSize: 14, fontFamily: font.regular, color: c.muted },
  input: { minHeight: 48, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink },
  card: { backgroundColor: c.white, borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 12, gap: 4 },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  approve: { minHeight: 48, paddingHorizontal: 18, borderRadius: 8, backgroundColor: c.orange, justifyContent: 'center' },
  link: { fontSize: 15, fontFamily: font.bold, color: c.green },
  hide: { minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' },
  approveText: { fontSize: 15, fontFamily: font.bold, color: c.ink },
  error: { fontSize: 15, color: '#A33A2B', fontFamily: font.medium },
});
