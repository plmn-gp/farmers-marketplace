// "Докладвай": any signed-in person reports a farm, listing, chat or person; only the team reads reports.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from './touch';
import { authMessage } from '../lib/auth';
import { report } from '../lib/use-requests';
import { useSession } from '../lib/use-session';
import { color as c, font } from '../theme';

export type ReportTarget = 'farm' | 'listing' | 'request' | 'profile';

export function ReportLink({ type, id, label }: { type: ReportTarget; id: string; label: string }) {
  const { session } = useSession();
  const [state, setState] = useState<'closed' | 'open' | 'sent'>('closed');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!session) return;
    if (reason.trim().length < 3) { setError('Опиши накратко какво не е наред.'); return; }
    setBusy(true); setError('');
    const { error: failed } = await report(type, id, session.user.id, reason);
    setBusy(false);
    if (failed) { setError(authMessage(failed)); return; }
    setState('sent'); setReason('');
  }
  if (state === 'sent') return <Text style={s.muted}>Благодарим! Сигналът е получен и екипът ще го прегледа.</Text>;
  if (state === 'closed') return <Pressable accessibilityRole="button" style={s.action} onPress={() => setState('open')}>
    <Text style={s.danger}>{label}</Text></Pressable>;
  if (!session) return <View style={s.card}>
    <Text style={s.body}>Влез в профила си (таб „Профил“), за да докладваш.</Text>
    <Pressable accessibilityRole="button" style={s.action} onPress={() => setState('closed')}><Text style={s.plain}>Добре</Text></Pressable>
  </View>;
  return <View style={s.card}>
    <Text style={s.label}>Какво не е наред?</Text>
    <TextInput value={reason} onChangeText={setReason} style={s.input} multiline maxLength={1000} accessibilityLabel="Причина за сигнала" editable={!busy}/>
    {!!error && <Text style={s.danger}>{error}</Text>}
    <View style={s.row}>
      <Pressable accessibilityRole="button" style={s.primary} disabled={busy} onPress={send}><Text style={s.primaryText}>Изпрати сигнала</Text></Pressable>
      <Pressable accessibilityRole="button" style={s.action} onPress={() => setState('closed')}><Text style={s.plain}>Отказ</Text></Pressable>
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: c.white, borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 12, gap: 8 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  action: { minHeight: 44, justifyContent: 'center' },
  label: { fontSize: 15, fontFamily: font.bold, color: c.ink },
  body: { fontSize: 15, fontFamily: font.regular, color: c.ink },
  muted: { fontSize: 14, fontFamily: font.regular, color: c.muted, paddingVertical: 8 },
  danger: { fontSize: 15, color: '#A33A2B', fontFamily: font.bold },
  plain: { fontSize: 15, color: c.green, fontFamily: font.bold },
  input: { minHeight: 80, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, paddingTop: 10,
    fontSize: 16, fontFamily: font.regular, color: c.ink, textAlignVertical: 'top' },
  primary: { minHeight: 48, paddingHorizontal: 16, borderRadius: 8, backgroundColor: c.orange, justifyContent: 'center' },
  primaryText: { fontSize: 15, color: c.ink, fontFamily: font.bold },
});
