// The Заявки tab: requests the person sent (Купувам) and requests to their farms (Продавам).
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { money } from '../lib/catalogue';
import { amountText, fulfilmentNames, messageTime, requestTotal, statusNames, type RequestStatus, type Role } from '../lib/requests';
import { useMyFarms } from '../lib/use-farms';
import { useRequests } from '../lib/use-requests';
import { useSession } from '../lib/use-session';
import { color as c, font, text } from '../theme';
import { SignIn } from './account';
import { Pressable } from './touch';
import { Empty } from './ui';

const statusColors: Record<RequestStatus, { bg: string; fg: string }> = {
  pending: { bg: '#FBE6CF', fg: '#7A4511' }, changed: { bg: '#FBE6CF', fg: '#7A4511' },
  accepted: { bg: c.sage, fg: c.green }, completed: { bg: c.sage, fg: c.green },
  declined: { bg: '#EFE7E5', fg: '#7D2E23' }, cancelled: { bg: '#EFE7E5', fg: '#7D2E23' }, expired: { bg: '#EFE7E5', fg: '#7D2E23' },
};

export function RequestsTab() {
  const { session, ready, available } = useSession();
  const userId = session?.user.id;
  const { rows, error } = useRequests(userId);
  const { farms } = useMyFarms(userId);
  const [side, setSide] = useState<Role>('buyer');
  const farmIds = useMemo(() => new Set((farms ?? []).map((f) => f.id)), [farms]);
  const title = <Text accessibilityRole="header" style={s.title}>Заявки</Text>;

  if (!available) return <>{title}<Text style={s.pad}>Заявките изискват връзка със сървъра.</Text></>;
  if (!ready) return <>{title}<ActivityIndicator color={c.green}/></>;
  if (!session) return <>{title}<SignIn title="Влез, за да пращаш заявки" body="Така фермите знаят кой пита и можете да си пишете."/></>;

  const mine = (rows ?? []).filter((r) => (side === 'buyer' ? r.buyer_id === userId : farmIds.has(r.farm_id)));
  const fresh = (rows ?? []).filter((r) => farmIds.has(r.farm_id) && r.status === 'pending').length;
  const empty = side === 'buyer'
    ? <Empty title="Още нямаш заявки" body="Сложи продукти в кошницата и я изпрати до производителя. Отговорът идва тук." action="Разгледай пазара" onPress={() => router.setParams({ page: 'Пазар' })}/>
    : farmIds.size
      ? <Empty title="Още няма заявки" body="Когато купувач прати заявка до твоята ферма, ще я видиш тук." action="Моите обяви" onPress={() => router.push('/listings')}/>
      : <Empty title="Още не продаваш" body="Създай ферма, за да получаваш заявки." action="Започни да продаваш" onPress={() => router.push('/add')}/>;
  return <View style={{ flex: 1 }}>
    {title}
    <View style={s.segments} accessibilityRole="tablist">
      {(['buyer', 'seller'] as Role[]).map((r) => <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected: side === r }}
        style={[s.segment, side === r && s.segmentOn]} onPress={() => setSide(r)}>
        <Text style={side === r ? text.link : s.segmentText}>{r === 'buyer' ? 'Купувам' : fresh ? `Продавам, ${fresh} ${fresh === 1 ? 'нова' : 'нови'}` : 'Продавам'}</Text>
      </Pressable>)}
    </View>
    {!!error && <Text style={[text.error, { padding: 16 }]}>{error}</Text>}
    {!rows ? <ActivityIndicator color={c.green} style={{ marginTop: 32 }}/>
      : <FlatList data={mine} keyExtractor={(r) => r.id} contentContainerStyle={{ flexGrow: 1 }} ListEmptyComponent={empty}
        renderItem={({ item: r }) => <Pressable accessibilityRole="button" style={s.row} onPress={() => router.push({ pathname: '/request', params: { id: r.id } })}>
          <View style={s.top}>
            <Text style={[text.strong, { flex: 1, fontSize: 17 }]}>{side === 'buyer' ? r.farm?.name : r.buyer?.display_name || 'Купувач'}</Text>
            <Text style={[s.badge, { backgroundColor: statusColors[r.status].bg, color: statusColors[r.status].fg }]}>{statusNames[r.status]}</Text>
          </View>
          <Text style={text.body} numberOfLines={2}>{r.items.map((i) => `${i.title} ${amountText(i.quantity, i.unit)}`).join(', ')}</Text>
          <View style={s.top}>
            <Text style={[text.caption, { flex: 1 }]}>{fulfilmentNames[r.fulfilment]}, {messageTime(r.updated_at)}</Text>
            <Text style={text.strong}>{money(requestTotal(r.items))}</Text>
          </View>
        </Pressable>}/>}
  </View>;
}

const s = StyleSheet.create({
  title: { ...text.screen, paddingHorizontal: 16, paddingTop: 22, paddingBottom: 8 },
  pad: { ...text.body, padding: 16 },
  segments: { flexDirection: 'row', borderBottomWidth: 1, borderColor: c.border },
  segment: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  segmentOn: { borderColor: c.green },
  segmentText: { ...text.body, fontFamily: font.medium },
  row: { gap: 5, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: c.border },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { fontSize: 13, fontFamily: font.bold, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden' },
});
