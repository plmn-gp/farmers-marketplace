// The Заявки tab: the basket, requests the person sent (Купувам) and requests to their farms (Продавам).
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable } from './touch';
import { Minus, Plus, X } from './icons';
import { AccountPanel } from './account';
import { useMyFarms } from './seller';
import { authMessage } from '../lib/auth';
import { basket, useBasket, type BasketEntry } from '../lib/basket';
import { money } from '../lib/catalogue';
import {
  actionsFor, fulfilmentNames, fulfilmentsFor, isOpen, MAX_MESSAGE, messageTime, requestProblem, requestTotal,
  sharedContact, splitBasket, statusNames, type Fulfilment, type RequestStatus, type Role,
} from '../lib/requests';
import { priceCents } from '../lib/listing';
import { supabase } from '../lib/supabase';
import { blockParty, proposeChange, report, sendMessage, sendRequest, setStatus, shareContact, useMessages, useRequests, type RequestRow } from '../lib/use-requests';
import { useSession } from '../lib/use-session';
import { color as c, font } from '../theme';

const statusColors: Record<RequestStatus, { bg: string; fg: string }> = {
  pending: { bg: '#FBE6CF', fg: '#7A4511' }, changed: { bg: '#FBE6CF', fg: '#7A4511' },
  accepted: { bg: c.sage, fg: c.green }, completed: { bg: c.sage, fg: c.green },
  declined: { bg: '#EFE7E5', fg: '#7D2E23' }, cancelled: { bg: '#EFE7E5', fg: '#7D2E23' }, expired: { bg: '#EFE7E5', fg: '#7D2E23' },
};
const Badge = ({ status }: { status: RequestStatus }) =>
  <Text style={[s.badge, { backgroundColor: statusColors[status].bg, color: statusColors[status].fg }]}>{statusNames[status]}</Text>;

export function RequestsTab() {
  const { session, ready, available } = useSession();
  const userId = session?.user.id;
  const { rows, error } = useRequests(userId);
  const { farms } = useMyFarms(userId);
  const entries = useBasket();
  const [side, setSide] = useState<Role>('buyer');
  const [open, setOpen] = useState<string | null>(null);
  const [sending, setSending] = useState<BasketEntry[] | null>(null);
  const farmIds = useMemo(() => new Set((farms ?? []).map((f) => f.id)), [farms]);

  if (!available) return <Text style={s.body}>Заявките изискват връзка със сървъра.</Text>;
  if (!ready) return <ActivityIndicator color={c.green}/>;
  if (!session) return <View style={s.gap}>
    <Text style={s.heading}>Заявки</Text>
    <Text style={s.body}>Влез, за да изпращаш заявки до ферми и да говориш с тях.</Text>
    {entries.length > 0 && <Text style={s.body}>В кошницата имаш {entries.length} продукта.</Text>}
    <AccountPanel/>
  </View>;

  const mine = (rows ?? []).filter((r) => (side === 'buyer' ? r.buyer_id === userId : farmIds.has(r.farm_id)));
  const fresh = (rows ?? []).filter((r) => farmIds.has(r.farm_id) && r.status === 'pending').length;
  const current = rows?.find((r) => r.id === open);

  return <View style={s.gap}>
    <View style={s.segments}>
      {(['buyer', 'seller'] as Role[]).map((r) => <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected: side === r }}
        style={[s.segment, side === r && s.segmentOn]} onPress={() => setSide(r)}>
        <Text style={side === r ? s.segmentTextOn : s.segmentText}>{r === 'buyer' ? 'Купувам' : fresh ? `Продавам · ${fresh} нови` : 'Продавам'}</Text>
      </Pressable>)}
    </View>
    {side === 'buyer' && entries.length > 0 && <Basket entries={entries} send={setSending}/>}
    {!!error && <Text style={s.error}>{error}</Text>}
    {!rows ? <ActivityIndicator color={c.green}/> : !mine.length
      ? <Text style={s.body}>{side === 'buyer'
        ? 'Още нямаш заявки. Добави продукти в кошницата от каталога и ги изпрати до фермата.'
        : farmIds.size ? 'Още няма заявки за твоята ферма.' : 'Създай ферма от таб „Добави“, за да получаваш заявки.'}</Text>
      : mine.map((r) => <Pressable key={r.id} accessibilityRole="button" style={s.row} onPress={() => setOpen(r.id)}>
        <View style={s.rowTop}>
          <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
            {side === 'buyer' ? r.farm?.name : r.buyer?.display_name || 'Купувач'}
          </Text>
          <Badge status={r.status}/>
        </View>
        <Text style={s.body} numberOfLines={1}>{r.items.map((i) => `${i.title} ${i.quantity} ${i.unit}`).join(' · ')}</Text>
        <Text style={s.muted}>{fulfilmentNames[r.fulfilment]} · {money(requestTotal(r.items))} · {messageTime(r.updated_at)}</Text>
      </Pressable>)}
    {current && <RequestScreen request={current} role={current.buyer_id === userId ? 'buyer' : 'seller'} userId={userId!} close={() => setOpen(null)}/>}
    {sending && <SendSheet entries={sending} close={() => setSending(null)} sent={(id) => { setSending(null); setOpen(id); }}/>}
  </View>;
}

function Basket({ entries, send }: { entries: BasketEntry[]; send: (e: BasketEntry[]) => void }) {
  const parts = splitBasket(entries.map((e) => ({ listingId: e.listing.id, farmId: e.listing.seller.id, quantity: e.quantity })));
  return <View style={s.card}>
    <Text style={s.name}>Кошница</Text>
    {parts.length > 1 && <Text style={s.muted}>Продуктите са от {parts.length} ферми, затова ще изпратиш отделна заявка до всяка.</Text>}
    {parts.map((part) => {
      const lines = entries.filter((e) => e.listing.seller.id === part.farmId);
      return <View key={part.farmId} style={s.farmPart}>
        <Text style={s.label}>{lines[0].listing.seller.name}</Text>
        {lines.map((e) => <View key={e.listing.id} style={s.line}>
          <Text style={[s.body, { flex: 1 }]} numberOfLines={1}>{e.listing.name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Намали ${e.listing.name}`} style={s.icon}
            onPress={() => (e.quantity - 1 < e.listing.minimum ? basket.remove([e.listing.id]) : basket.setQuantity(e.listing.id, e.quantity - 1))}>
            <Minus size={18} color={c.green}/></Pressable>
          <Text style={s.qty}>{e.quantity} {e.listing.unit}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Увеличи ${e.listing.name}`} style={s.icon}
            onPress={() => basket.setQuantity(e.listing.id, e.quantity + 1)}><Plus size={18} color={c.green}/></Pressable>
        </View>)}
        <Pressable accessibilityRole="button" style={s.primary} onPress={() => send(lines)}>
          <Text style={s.primaryText}>Изпрати заявка · {money(lines.reduce((t, e) => t + e.listing.cents * e.quantity, 0))}</Text>
        </Pressable>
      </View>;
    })}
  </View>;
}

function SendSheet({ entries, close, sent }: { entries: BasketEntry[]; close: () => void; sent: (id: string) => void }) {
  const farm = entries[0].listing.seller;
  const [ways, setWays] = useState<Fulfilment[]>(['pickup']);
  const [form, setForm] = useState({ fulfilment: 'pickup' as Fulfilment, time: '', note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase!.from('farms').select('offers_pickup,offers_delivery,market_note').eq('id', farm.id).single().then(({ data }) => {
      if (!data) return;
      const options = fulfilmentsFor(data);
      setWays(options);
      setForm((f) => (options.includes(f.fulfilment) ? f : { ...f, fulfilment: options[0] }));
    });
  }, [farm.id]);
  async function submit() {
    const problem = requestProblem(form);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    const { data, error: failed } = await sendRequest({
      items: entries.map((e) => ({ listingId: e.listing.id, quantity: e.quantity })), fulfilment: form.fulfilment, time: form.time, note: form.note,
    });
    setBusy(false);
    if (failed || !data) { setError(authMessage(failed)); return; }
    basket.remove(entries.map((e) => e.listing.id));
    sent(data as string);
  }
  return <Modal animationType="slide" onRequestClose={close}>
    <SafeAreaView style={s.screen}>
      <View style={s.wrap}>
        <View style={s.head}><Text style={[s.heading, { flex: 1 }]}>Изпрати заявка</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Затвори" style={s.icon} onPress={close}><X color={c.ink}/></Pressable></View>
        <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
          <View style={s.card}>
            <Text style={s.name}>{farm.name} · {farm.location}</Text>
            {entries.map((e) => <Text key={e.listing.id} style={s.body}>{e.listing.name} · {e.quantity} {e.listing.unit} · {money(e.listing.cents * e.quantity)}</Text>)}
          </View>
          <Text style={s.label}>Как ще вземеш продукцията</Text>
          <View style={s.chips}>{ways.map((w) => <Pressable key={w} accessibilityRole="radio" accessibilityState={{ checked: form.fulfilment === w }}
            style={[s.chip, form.fulfilment === w && s.chipOn]} onPress={() => setForm({ ...form, fulfilment: w })}>
            <Text style={form.fulfilment === w ? s.chipTextOn : s.body}>{fulfilmentNames[w]}</Text></Pressable>)}</View>
          <Text style={s.label}>Удобно време (по желание)</Text>
          <TextInput value={form.time} onChangeText={(time) => setForm({ ...form, time })} style={s.input} maxLength={120}
            placeholder="напр. събота сутрин" placeholderTextColor={c.muted} accessibilityLabel="Удобно време"/>
          <Text style={s.label}>Съобщение до фермата (по желание)</Text>
          <TextInput value={form.note} onChangeText={(note) => setForm({ ...form, note })} style={[s.input, s.multiline]} multiline maxLength={500}
            placeholderTextColor={c.muted} accessibilityLabel="Съобщение до фермата"/>
          <Text style={s.muted}>Цените се запазват в момента на изпращане. Заявката не е задължаваща, докато фермата не я приеме. След изпращане се отваря чат с фермата.</Text>
          {!!error && <Text style={s.error}>{error}</Text>}
        </ScrollView>
        <Pressable accessibilityRole="button" style={[s.primary, s.bottom, busy && { opacity: 0.7 }]} disabled={busy} onPress={submit}>
          {busy ? <ActivityIndicator color={c.ink}/> : <Text style={s.primaryText}>Изпрати заявката</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  </Modal>;
}

function RequestScreen({ request: r, role, userId, close }: { request: RequestRow; role: Role; userId: string; close: () => void }) {
  const { messages, add } = useMessages(r.id);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [confirm, setConfirm] = useState<RequestStatus | null>(null);
  const [sharing, setSharing] = useState<'address' | 'phone' | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [reported, setReported] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [blocking, setBlocking] = useState<'ask' | 'done' | null>(null);
  const proposal = r.status === 'changed';
  const actions = actionsFor(r.status, role);
  const open = isOpen(r.status);

  async function act(status: RequestStatus) {
    if (status === 'changed') { setProposing(true); return; }
    if ((status === 'declined' || status === 'cancelled') && confirm !== status) { setConfirm(status); return; }
    const withReason = status === 'cancelled' && role === 'seller';
    if (withReason && cancelReason.trim().length < 3) { setError('Напиши защо отменяш, купувачът ще го види.'); return; }
    setConfirm(null); setBusy(true); setError('');
    const { error: failed } = await setStatus(r.id, status, withReason ? cancelReason : undefined);
    setBusy(false);
    if (failed) setError(authMessage(failed));
  }
  async function share(what: 'address' | 'phone') {
    setSharing(null); setError('');
    const { error: failed } = await shareContact(r.id, what);
    if (failed) setError(failed.message.includes('nothing saved') ? 'Нямаш запазен адрес или телефон. Добави ги в данните на фермата.' : authMessage(failed));
  }
  async function sendReport() {
    if (reason.trim().length < 3) { setError('Опиши накратко какво не е наред.'); return; }
    const { error: failed } = await report('request', r.id, userId, reason);
    if (failed) { setError(authMessage(failed)); return; }
    setReporting(false); setReported(true); setReason('');
  }
  async function block() {
    if (blocking !== 'ask') { setBlocking('ask'); return; }
    const { error: failed } = await blockParty(r.id);
    if (failed) { setError(authMessage(failed)); setBlocking(null); return; }
    setBlocking('done');
  }
  async function send() {
    const body = text.trim();
    if (!body) return;
    setText('');
    const { data, error: failed } = await sendMessage(r.id, userId, body);
    if (failed || !data) { setText(body); setError(authMessage(failed)); return; }
    add(data);
  }

  return <Modal animationType="slide" onRequestClose={close}>
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Text style={s.muted}>{role === 'buyer' ? 'Заявка до' : 'Заявка от'}</Text>
            <Text style={s.heading} numberOfLines={1}>{role === 'buyer' ? r.farm?.name : r.buyer?.display_name || 'Купувач'}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Затвори" style={s.icon} onPress={close}><X color={c.ink}/></Pressable>
        </View>
        <FlatList
          data={messages ?? []} keyExtractor={(m) => String(m.id)} contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled"
          ListHeaderComponent={<View style={s.gap}>
            <View style={s.card}>
              <View style={s.rowTop}><Text style={[s.label, { flex: 1 }]}>{fulfilmentNames[r.fulfilment]}{r.preferred_time ? ` · ${r.preferred_time}` : ''}</Text><Badge status={r.status}/></View>
              {r.items.map((i) => <View key={i.id} style={{ gap: 2 }}>
                <View style={s.rowTop}>
                  <Text style={[s.body, { flex: 1 }, proposal && i.proposed_quantity === 0 && s.struck]}>{i.title} · {i.quantity} {i.unit}</Text>
                  <Text style={[s.body, proposal && (i.proposed_quantity !== null || i.proposed_price_cents !== null) && s.struck]}>{money(Math.round(i.quantity * i.price_cents))}</Text>
                </View>
                {proposal && (i.proposed_quantity !== null || i.proposed_price_cents !== null) && <Text style={s.proposed}>
                  {i.proposed_quantity === 0 ? 'Предложено: без този продукт'
                    : `Предложено: ${i.proposed_quantity ?? i.quantity} ${i.unit} по ${money(i.proposed_price_cents ?? i.price_cents)}`}
                </Text>}
              </View>)}
              {proposal && r.proposed_time && <Text style={s.proposed}>Предложено време: {r.proposed_time}</Text>}
              <View style={s.rowTop}><Text style={[s.name, { flex: 1 }]}>Общо</Text>
                <Text style={s.name}>{proposal ? `${money(requestTotal(r.items, true))} (беше ${money(requestTotal(r.items))})` : money(requestTotal(r.items))}</Text></View>
              {!!r.note && <Text style={s.muted}>„{r.note}“</Text>}
              {proposal && <Text style={s.muted}>{role === 'buyer' ? 'Фермата предлага промяна. Приеми я или я откажи: при отказ заявката остава както си я изпратил.' : 'Чакаш купувача да приеме или откаже промяната.'}</Text>}
              {r.status === 'pending' && role === 'seller' && <Text style={s.muted}>Без отговор заявката изтича 72 часа след изпращането.</Text>}
              <View style={s.actions}>{actions.map((a) => <Pressable key={a.status} accessibilityRole="button" disabled={busy}
                style={a.tone === 'primary' ? s.actPrimary : a.tone === 'plain' ? s.actPlain : s.actDanger} onPress={() => act(a.status)}>
                <Text style={a.tone === 'primary' ? s.primaryText : a.tone === 'plain' ? s.chipTextOn : s.danger}>
                  {confirm === a.status ? 'Потвърди: ' + a.label.toLowerCase() : a.label}</Text>
              </Pressable>)}</View>
              {confirm === 'cancelled' && role === 'seller' && <TextInput value={cancelReason} onChangeText={setCancelReason}
                style={s.input} maxLength={300} placeholder="Причина, напр. градушка унищожи реколтата" placeholderTextColor={c.muted}
                accessibilityLabel="Причина за отмяната"/>}
              {r.status === 'cancelled' && !!r.cancel_reason && <Text style={s.proposed}>Фермата отмени: {r.cancel_reason}</Text>}
              {!!error && <Text style={s.error}>{error}</Text>}
            </View>
            {role === 'seller' && open && <View style={s.card}>
              <Text style={s.label}>Уговорете място за среща</Text>
              <Text style={s.muted}>Можеш да изпратиш запазения адрес или телефон на фермата в чата. Купувачът ще ги види.</Text>
              {sharing ? <View style={s.gap}>
                <Text style={s.body}>{sharing === 'address' ? 'Да изпратя ли адреса на фермата на този купувач?' : 'Да изпратя ли телефона ти на този купувач?'}</Text>
                <Text style={s.muted}>Изпратеното не може да се върне: купувачът ще го вижда в чата. Приложението не отговаря за информацията, която споделяте в чата.</Text>
                <View style={s.actions}>
                  <Pressable accessibilityRole="button" style={s.actPrimary} onPress={() => share(sharing)}><Text style={s.primaryText}>Да, изпрати</Text></Pressable>
                  <Pressable accessibilityRole="button" style={s.actPlain} onPress={() => setSharing(null)}><Text style={s.chipTextOn}>Не</Text></Pressable>
                </View>
              </View> : <View style={s.actions}>
                <Pressable accessibilityRole="button" style={s.actPlain} onPress={() => setSharing('address')}><Text style={s.chipTextOn}>Изпрати адреса ми</Text></Pressable>
                <Pressable accessibilityRole="button" style={s.actPlain} onPress={() => setSharing('phone')}><Text style={s.chipTextOn}>Изпрати телефона ми</Text></Pressable>
              </View>}
            </View>}
            <View style={s.warning}>
              <Text style={s.warningTitle}>Не плащай предварително.</Text>
              <Text style={s.warningText}>Уговорете мястото и плащането тук, при среща. Приложението не отговаря за информацията, която споделяте в чата.</Text>
            </View>
            {reported ? <Text style={s.muted}>Благодарим! Екипът ще прегледа сигнала.</Text> : reporting ? <View style={s.card}>
              <Text style={s.label}>Какво не е наред?</Text>
              <TextInput value={reason} onChangeText={setReason} style={[s.input, s.multiline]} multiline maxLength={1000} accessibilityLabel="Причина за сигнала"/>
              <View style={s.actions}>
                <Pressable accessibilityRole="button" style={s.actPrimary} onPress={sendReport}><Text style={s.primaryText}>Изпрати сигнала</Text></Pressable>
                <Pressable accessibilityRole="button" style={s.actPlain} onPress={() => setReporting(false)}><Text style={s.chipTextOn}>Отказ</Text></Pressable>
              </View>
            </View> : <View style={s.actions}>
              <Pressable accessibilityRole="button" style={s.action} onPress={() => setReporting(true)}><Text style={s.danger}>Докладвай проблем</Text></Pressable>
              {blocking === 'done' ? <Text style={[s.muted, s.action]}>Блокиран. Повече не можете да си пишете.</Text>
                : <Pressable accessibilityRole="button" style={s.action} onPress={block}>
                  <Text style={s.danger}>{blocking === 'ask' ? (role === 'buyer' ? 'Потвърди: блокирай фермата' : 'Потвърди: блокирай купувача') : 'Блокирай'}</Text></Pressable>}
            </View>}
            {messages === null && <ActivityIndicator color={c.green}/>}
          </View>}
          renderItem={({ item: m }) => {
            const own = m.sender_id === userId;
            return <View style={[s.bubble, own ? s.own : s.other]}>
              <Text style={own ? s.ownText : s.body}>{m.body}</Text>
              <ContactLinks body={m.body} fromFarm={m.sender_id !== r.buyer_id} own={own}/>
              <Text style={own ? s.ownTime : s.time}>{messageTime(m.created_at)}</Text>
            </View>;
          }}
        />
        {open ? <View style={s.composer}>
          <TextInput value={text} onChangeText={setText} style={[s.input, { flex: 1 }]} placeholder="Напиши съобщение…" placeholderTextColor={c.muted}
            maxLength={MAX_MESSAGE} multiline accessibilityLabel="Съобщение"/>
          <Pressable accessibilityRole="button" style={s.sendBtn} onPress={send}><Text style={s.sendText}>Изпрати</Text></Pressable>
        </View> : <Text style={[s.muted, { paddingVertical: 12 }]}>Заявката е {statusNames[r.status].toLowerCase()}. Чатът остава за четене.</Text>}
      </KeyboardAvoidingView>
      {proposing && <ProposeSheet request={r} close={() => setProposing(false)}/>}
    </SafeAreaView>
  </Modal>;
}

function ContactLinks({ body, fromFarm, own }: { body: string; fromFarm: boolean; own: boolean }) {
  const contact = sharedContact(body, fromFarm);
  if (!contact) return null;
  const link = own ? s.ownLink : s.link;
  const open = (url: string) => { Linking.openURL(url).catch(() => {}); };
  return contact.kind === 'address'
    ? <View style={s.links}>
      <Pressable accessibilityRole="link" style={s.linkBtn} onPress={() => open(contact.google)}><Text style={link}>Google Maps</Text></Pressable>
      <Pressable accessibilityRole="link" style={s.linkBtn} onPress={() => open(contact.waze)}><Text style={link}>Waze</Text></Pressable>
    </View>
    : <Pressable accessibilityRole="link" style={s.linkBtn} onPress={() => open(contact.tel)}><Text style={link}>Обади се</Text></Pressable>;
}

function ProposeSheet({ request: r, close }: { request: RequestRow; close: () => void }) {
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
    if (!changes.some((c) => c.quantity !== null || c.priceCents !== null) && !newTime) { setError('Промени поне едно нещо.'); return; }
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
      <View style={s.wrap}>
        <View style={s.head}><Text style={[s.heading, { flex: 1 }]}>Предложи промяна</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Затвори" style={s.icon} onPress={close}><X color={c.ink}/></Pressable></View>
        <ScrollView contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
          <Text style={s.muted}>Купувачът ще трябва да приеме промяната. Ако я откаже, заявката остава както е изпратена.</Text>
          {lines.map((l) => <View key={l.id} style={s.card}>
            <View style={s.rowTop}><Text style={[s.name, { flex: 1 }, !l.keep && s.struck]}>{l.title}</Text>
              <Pressable accessibilityRole="button" style={s.action} onPress={() => set(l.id, { keep: !l.keep })}>
                <Text style={l.keep ? s.danger : s.chipTextOn}>{l.keep ? 'Нямам го' : 'Върни'}</Text></Pressable></View>
            {l.keep && <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, gap: 4 }}><Text style={s.label}>Количество ({l.unit})</Text>
                <TextInput value={l.quantity} onChangeText={(v) => set(l.id, { quantity: v })} style={s.input} keyboardType="decimal-pad" accessibilityLabel={`Количество ${l.title}`}/></View>
              <View style={{ flex: 1, gap: 4 }}><Text style={s.label}>Цена (€/{l.unit})</Text>
                <TextInput value={l.price} onChangeText={(v) => set(l.id, { price: v })} style={s.input} keyboardType="decimal-pad" accessibilityLabel={`Цена ${l.title}`}/></View>
            </View>}
          </View>)}
          <Text style={s.label}>Време</Text>
          <TextInput value={time} onChangeText={setTime} style={s.input} maxLength={120} placeholder="напр. неделя след 10" placeholderTextColor={c.muted} accessibilityLabel="Време"/>
          {!!error && <Text style={s.error}>{error}</Text>}
        </ScrollView>
        <Pressable accessibilityRole="button" style={[s.primary, s.bottom, busy && { opacity: 0.7 }]} disabled={busy} onPress={submit}>
          {busy ? <ActivityIndicator color={c.ink}/> : <Text style={s.primaryText}>Изпрати предложението</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.cream },
  wrap: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 16 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 60, gap: 8 },
  gap: { gap: 10, paddingBottom: 16 },
  heading: { fontSize: 22, fontFamily: font.title, color: c.ink },
  name: { fontFamily: font.bold, fontSize: 17, color: c.ink },
  body: { fontSize: 16, lineHeight: 22, color: c.ink, fontFamily: font.regular },
  muted: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: c.muted },
  label: { fontSize: 15, fontFamily: font.bold, color: c.ink },
  error: { fontSize: 15, color: '#A33A2B', fontFamily: font.medium },
  danger: { fontSize: 15, color: '#A33A2B', fontFamily: font.bold },
  badge: { fontSize: 12, fontFamily: font.bold, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden' },
  segments: { flexDirection: 'row', borderBottomWidth: 1, borderColor: c.border },
  segment: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { borderBottomWidth: 3, borderColor: c.green },
  segmentText: { fontSize: 16, fontFamily: font.medium, color: c.muted },
  segmentTextOn: { fontSize: 16, fontFamily: font.bold, color: c.green },
  row: { backgroundColor: c.white, borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 12, gap: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { backgroundColor: c.white, borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 12, gap: 8 },
  farmPart: { gap: 6, paddingTop: 6, borderTopWidth: 1, borderColor: c.border },
  line: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  qty: { minWidth: 64, textAlign: 'center', fontSize: 15, fontFamily: font.bold, color: c.ink },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 44, justifyContent: 'center' },
  primary: { minHeight: 52, borderRadius: 8, backgroundColor: c.orange, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  primaryText: { fontSize: 16, color: c.ink, fontFamily: font.bold },
  bottom: { marginVertical: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.white, justifyContent: 'center' },
  chipOn: { backgroundColor: c.sage, borderColor: c.green },
  chipTextOn: { fontSize: 15, color: c.green, fontFamily: font.bold },
  input: { minHeight: 48, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink },
  multiline: { minHeight: 80, paddingTop: 10, textAlignVertical: 'top' },
  struck: { textDecorationLine: 'line-through', color: c.muted },
  proposed: { fontSize: 14, fontFamily: font.bold, color: '#7A4511' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actPrimary: { minHeight: 48, paddingHorizontal: 16, borderRadius: 8, backgroundColor: c.orange, justifyContent: 'center' },
  actPlain: { minHeight: 48, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: c.green, justifyContent: 'center' },
  actDanger: { minHeight: 48, paddingHorizontal: 8, justifyContent: 'center' },
  warning: { backgroundColor: '#FBE6CF', borderRadius: 8, padding: 12, gap: 2 },
  warningTitle: { fontSize: 15, fontFamily: font.bold, color: '#5C330C' },
  warningText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: '#5C330C' },
  bubble: { maxWidth: '80%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  own: { alignSelf: 'flex-end', backgroundColor: c.green, borderBottomRightRadius: 4 },
  other: { alignSelf: 'flex-start', backgroundColor: c.white, borderWidth: 1, borderColor: c.border, borderBottomLeftRadius: 4 },
  ownText: { fontSize: 16, lineHeight: 22, color: c.white, fontFamily: font.regular },
  time: { fontSize: 11, color: c.muted, fontFamily: font.regular },
  ownTime: { fontSize: 11, color: c.white, opacity: 0.8, fontFamily: font.regular },
  links: { flexDirection: 'row', gap: 16 },
  linkBtn: { minHeight: 44, justifyContent: 'center' },
  link: { fontSize: 15, fontFamily: font.bold, color: c.green, textDecorationLine: 'underline' },
  ownLink: { fontSize: 15, fontFamily: font.bold, color: c.white, textDecorationLine: 'underline' },
  composer: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', paddingVertical: 10, borderTopWidth: 1, borderColor: c.border },
  sendBtn: { minHeight: 48, paddingHorizontal: 14, borderRadius: 8, backgroundColor: c.green, justifyContent: 'center' },
  sendText: { color: c.white, fontFamily: font.bold, fontSize: 15 },
});
