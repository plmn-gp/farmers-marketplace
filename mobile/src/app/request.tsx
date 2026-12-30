// One request: where it stands, what was asked for, what each side may do next, and the chat.
import { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SignIn } from '../components/account';
import { ArrowUp, Check, EllipsisVertical } from '../components/icons';
import { ProductPhoto } from '../components/photo';
import { ProposeSheet } from '../components/propose-sheet';
import { ReportLink } from '../components/report';
import { Pressable } from '../components/touch';
import { Band, Button, Empty, IconButton, Page, SubHeader } from '../components/ui';
import { authMessage } from '../lib/auth';
import { findListing, money } from '../lib/catalogue';
import { useMarketplace } from '../lib/market-context';
import {
  actionsFor, amountText, fulfilmentNames, isOpen, MAX_MESSAGE, messageTime, requestSteps, requestTotal, sharedContact, statusNames, statusNotice, stepsDone,
  type RequestStatus, type Role,
} from '../lib/requests';
import { blockParty, sendMessage, setStatus, shareContact, useMessages, useRequests, type RequestRow } from '../lib/use-requests';
import { useSession } from '../lib/use-session';
import { color as c, font, text } from '../theme';

export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, ready } = useSession();
  const { rows, error } = useRequests(session?.user.id);
  const request = rows?.find((r) => r.id === id);
  if (session && request) return <Request key={request.id} request={request} role={request.buyer_id === session.user.id ? 'buyer' : 'seller'} userId={session.user.id}/>;
  return <Page title="Заявка">
    {!ready || (session && !rows) ? <ActivityIndicator color={c.green} style={{ marginTop: 40 }}/>
      : !session ? <SignIn title="Влез, за да видиш заявката" body="Заявките се виждат само от купувача и фермата."/>
      : <Empty title="Заявката не е намерена" body={error || undefined} action="Към заявките" onPress={() => router.dismissTo({ pathname: '/', params: { page: 'Заявки' } })}/>}
  </Page>;
}

function Steps({ done }: { done: number }) {
  return <View style={s.steps} accessible accessibilityLabel={`Състояние: ${requestSteps[done - 1]}, стъпка ${done} от 3`}>
    {requestSteps.map((name, i) => <View key={name} style={s.step}>
      {i > 0 && <View style={[s.join, i < done && { backgroundColor: c.green, height: 2 }]}/>}
      <View style={[s.circle, i < done && s.circleOn]}>{i < done && <Check size={16} color={c.white}/>}</View>
      <Text style={i < done ? s.stepOn : text.caption}>{name}</Text>
    </View>)}
  </View>;
}

function Request({ request: r, role, userId }: { request: RequestRow; role: Role; userId: string }) {
  const { market } = useMarketplace();
  const { messages, add } = useMessages(r.id);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [confirm, setConfirm] = useState<RequestStatus | null>(null);
  const [sharing, setSharing] = useState<'address' | 'phone' | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [blocking, setBlocking] = useState<'ask' | 'done' | null>(null);
  const proposal = r.status === 'changed';
  const actions = actionsFor(r.status, role);
  const open = isOpen(r.status);
  const done = stepsDone(r.status);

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
    if (failed) setError(failed.message.includes('nothing saved') ? 'Нямаш запазен адрес или телефон. Добави ги в „Моите данни“ в профила.' : authMessage(failed));
  }
  async function block() {
    if (blocking !== 'ask') { setBlocking('ask'); return; }
    const { error: failed } = await blockParty(r.id);
    if (failed) { setError(authMessage(failed)); setBlocking(null); return; }
    setBlocking('done');
  }
  async function send() {
    const message = body.trim();
    if (!message) return;
    setBody('');
    const { data, error: failed } = await sendMessage(r.id, userId, message);
    if (failed || !data) { setBody(message); setError(authMessage(failed)); return; }
    add(data);
  }

  const total = money(requestTotal(r.items));
  const time = r.preferred_time ? `, ${r.preferred_time}` : '';
  return <SafeAreaView style={s.screen}>
    <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SubHeader title={role === 'buyer' ? r.farm?.name ?? 'Ферма' : r.buyer?.display_name || 'Купувач'}
        note={role === 'buyer' ? r.farm?.settlement : `Заявка до ${r.farm?.name ?? 'твоята ферма'}`}
        right={<IconButton label="Докладвай или блокирай" expanded={menu} onPress={() => setMenu(!menu)}><EllipsisVertical size={22} color={c.ink}/></IconButton>}/>
      {menu && <View style={s.menu}>
        <ReportLink type="request" id={r.id} label="Докладвай чата"/>
        {role === 'seller' ? <ReportLink type="profile" id={r.buyer_id} label="Докладвай купувача"/>
          : <ReportLink type="farm" id={r.farm_id} label="Докладвай фермата"/>}
        {blocking === 'done' ? <Text style={[text.secondary, s.tall]}>Блокиран. Повече не можете да си пишете.</Text>
          : <Pressable accessibilityRole="button" style={s.tall} onPress={block}>
            <Text style={text.danger}>{blocking === 'ask' ? (role === 'buyer' ? 'Потвърди: блокирай фермата' : 'Потвърди: блокирай купувача') : 'Блокирай'}</Text></Pressable>}
      </View>}
      <FlatList data={messages ?? []} keyExtractor={(m) => String(m.id)} contentContainerStyle={{ paddingBottom: 14 }} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<>
          {done ? <Steps done={done}/> : <View style={s.notice}>
            <Text accessibilityRole="header" style={text.producer}>{statusNames[r.status]}</Text>
            <Text style={text.body}>{statusNotice(r.status, role, r.cancel_reason)}</Text>
          </View>}
          <Band/>
          <View style={s.items}>
            {r.items.map((i) => {
              const changed = proposal && (i.proposed_quantity !== null || i.proposed_price_cents !== null);
              return <View key={i.id} style={s.item}>
                <ProductPhoto item={findListing(market, i.listing_id)} style={s.thumb}/>
                <View style={{ flex: 1 }}>
                  <Text style={[text.strong, proposal && i.proposed_quantity === 0 && s.struck]}>{i.title}</Text>
                  <Text style={[text.secondary, changed && s.struck]}>{amountText(i.quantity, i.unit)}</Text>
                  {changed && <Text style={s.proposed}>{i.proposed_quantity === 0 ? 'Предложено: без този продукт'
                    : `Предложено: ${amountText(i.proposed_quantity ?? i.quantity, i.unit)} по ${money(i.proposed_price_cents ?? i.price_cents)}`}</Text>}
                </View>
                <Text style={[text.strong, changed && s.struck]}>{money(Math.round(i.quantity * i.price_cents))}</Text>
              </View>;
            })}
            <View style={s.total}>
              <Text style={[text.body, { flex: 1 }]}>{fulfilmentNames[r.fulfilment]}{time}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={text.sub}>{proposal ? money(requestTotal(r.items, true)) : total}</Text>
                {proposal && <Text style={text.caption}>беше {total}</Text>}
              </View>
            </View>
            {proposal && r.proposed_time && <Text style={s.proposed}>Предложено време: {r.proposed_time}</Text>}
            {!!r.note && <Text style={text.secondary}>„{r.note}“</Text>}
            {r.status === 'pending' && role === 'seller' && <Text style={text.secondary}>Без отговор заявката изтича 72 часа след изпращането.</Text>}
            {confirm === 'cancelled' && role === 'seller' && <TextInput value={cancelReason} onChangeText={setCancelReason}
              style={s.input} maxLength={300} placeholder="Причина, напр. градушка унищожи реколтата" placeholderTextColor={c.muted} accessibilityLabel="Причина за отмяната"/>}
            {actions.length > 0 && <View style={s.actions}>{actions.map((a) => <Button key={a.status} disabled={busy} tone={a.tone} onPress={() => act(a.status)}
              label={confirm === a.status ? 'Потвърди: ' + a.label.toLowerCase() : a.label}/>)}</View>}
            {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
          </View>
          {role === 'seller' && open && <><Band/><View style={s.items}>
            <Text style={text.strong}>Уговорете място за среща</Text>
            <Text style={text.secondary}>{sharing ? (sharing === 'address' ? 'Да изпратя ли адреса на фермата на този купувач?' : 'Да изпратя ли телефона ти на този купувач?')
              : 'Можеш да изпратиш запазения адрес или телефон на фермата в чата. Купувачът ще ги види.'}</Text>
            {sharing && <Text style={text.secondary}>Изпратеното не може да се върне: купувачът ще го вижда в чата. Приложението не отговаря за информацията, която споделяте в чата.</Text>}
            <View style={s.actions}>{sharing ? <>
              <Button label="Да, изпрати" onPress={() => share(sharing)}/><Button tone="plain" label="Не" onPress={() => setSharing(null)}/>
            </> : <>
              <Button tone="plain" label="Изпрати адреса ми" onPress={() => setSharing('address')}/><Button tone="plain" label="Изпрати телефона ми" onPress={() => setSharing('phone')}/>
            </>}</View>
          </View></>}
          <Band/>
          <View style={s.warning}>
            <Text style={s.warningTitle}>Не плащай предварително, а чак при срещата.</Text>
            <Text style={text.caption}>Приложението не отговаря за информацията, която споделяте в чата.</Text>
          </View>
          {messages === null && <ActivityIndicator color={c.green}/>}
        </>}
        renderItem={({ item: m }) => {
          const own = m.sender_id === userId;
          return <View style={[s.bubble, own ? s.own : s.other]}>
            <Text style={[text.body, own && { color: c.white }]}>{m.body}</Text>
            <ContactLinks body={m.body} fromFarm={m.sender_id !== r.buyer_id} own={own}/>
            <Text style={[s.time, own && { color: c.white }]}>{messageTime(m.created_at)}</Text>
          </View>;
        }}/>
      {open ? <View style={s.composer}>
        <TextInput value={body} onChangeText={setBody} style={[s.input, s.message]} placeholder="Напиши съобщение" placeholderTextColor={c.muted}
          maxLength={MAX_MESSAGE} multiline accessibilityLabel="Съобщение"/>
        <IconButton label="Изпрати съобщението" onPress={send} style={s.send}><ArrowUp size={23} color={c.white}/></IconButton>
      </View> : <Text style={s.closed}>Заявката е {statusNames[r.status].toLowerCase()}. Чатът остава за четене.</Text>}
    </KeyboardAvoidingView>
    {proposing && <ProposeSheet request={r} close={() => setProposing(false)}/>}
  </SafeAreaView>;
}

function ContactLinks({ body, fromFarm, own }: { body: string; fromFarm: boolean; own: boolean }) {
  const contact = sharedContact(body, fromFarm);
  if (!contact) return null;
  const links = contact.kind === 'address' ? [['Google Maps', contact.google], ['Waze', contact.waze]] : [['Обади се', contact.tel]];
  return <View style={{ flexDirection: 'row', gap: 16 }}>
    {links.map(([label, url]) => <Pressable key={label} accessibilityRole="link" style={s.tall} onPress={() => { Linking.openURL(url).catch(() => {}); }}>
      <Text style={[text.link, { textDecorationLine: 'underline' }, own && { color: c.white }]}>{label}</Text></Pressable>)}
  </View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.cream },
  wrap: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  menu: { paddingHorizontal: 16, borderBottomWidth: 1, borderColor: c.border },
  tall: { minHeight: 48, justifyContent: 'center' },
  steps: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  join: { position: 'absolute', top: 12, left: '-50%', right: '50%', marginHorizontal: 13, height: 1.5, backgroundColor: c.border },
  circle: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#A7AC9E', backgroundColor: c.cream, alignItems: 'center', justifyContent: 'center' },
  circleOn: { borderColor: c.green, backgroundColor: c.green },
  stepOn: { ...text.caption, fontFamily: font.bold, color: c.ink },
  notice: { gap: 4, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  items: { gap: 12, padding: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 60, height: 60 },
  total: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, borderTopWidth: 1, borderColor: c.border },
  struck: { textDecorationLine: 'line-through', color: c.muted },
  proposed: { ...text.caption, fontFamily: font.bold, color: '#7A4511' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink },
  warning: { gap: 2, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  warningTitle: { fontFamily: font.bold, fontSize: 14, lineHeight: 19, color: c.brown },
  bubble: { maxWidth: '78%', marginHorizontal: 16, marginBottom: 10, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  own: { alignSelf: 'flex-end', backgroundColor: c.green, borderBottomRightRadius: 2 },
  other: { alignSelf: 'flex-start', backgroundColor: c.white, borderWidth: 1, borderColor: c.border, borderBottomLeftRadius: 2 },
  time: { fontFamily: font.regular, fontSize: 13, color: c.muted, alignSelf: 'flex-end' },
  composer: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderColor: c.border },
  message: { flex: 1, maxHeight: 140, paddingTop: 13, paddingBottom: 13 },
  send: { width: 50, height: 50, borderRadius: 8, backgroundColor: c.green },
  closed: { ...text.secondary, padding: 16, borderTopWidth: 1, borderColor: c.border },
});
