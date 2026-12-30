// Моите обяви: each farm's state for the seller, and its listings with their actions.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SignIn } from '../components/account';
import { ListingEditor, type EditableListing } from '../components/listing-editor';
import { ProductPhoto } from '../components/photo';
import { Pressable } from '../components/touch';
import { Band, Button, Empty, Page } from '../components/ui';
import { authMessage } from '../lib/auth';
import { money } from '../lib/catalogue';
import { availabilityNames, daysSince, emptyListing, VISIBLE_DAYS, type Availability } from '../lib/listing';
import { supabase } from '../lib/supabase';
import { farmNote, useMyFarms, type MyFarm } from '../lib/use-farms';
import { useSession } from '../lib/use-session';
import { color as c, text } from '../theme';

export default function ListingsScreen() {
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  const { session, ready } = useSession();
  const { farms } = useMyFarms(session?.user.id);
  return <Page title="Моите обяви">
    {!ready || (session && !farms) ? <ActivityIndicator color={c.green} style={{ marginTop: 40 }}/>
      : !session ? <SignIn title="Влез, за да видиш обявите си" body="Тук ги редактираш, спираш и потвърждаваш."/>
      : !farms!.length ? <Empty title="Още нямаш ферма" action="Започни да продаваш" onPress={() => router.push('/add')}/>
      : <ScrollView>
        {notice === 'details' && <View style={s.notice}>
          <Text style={text.error}>Фермата е създадена, но адресът и телефонът не се запазиха.</Text>
          <Button label="Добави ги в „Моите данни“" onPress={() => router.push('/details')}/>
        </View>}
        <Button label="Нова обява" onPress={() => router.push('/add')} style={{ margin: 16 }}/>
        {farms!.map((f, i) => <View key={f.id}>{i > 0 && <Band/>}<FarmListings farm={f}/></View>)}
      </ScrollView>}
  </Page>;
}

type Row = {
  id: string; title: string; description: string; price_cents: number; unit: string; min_quantity: number;
  wholesale: boolean; availability: Availability; offers_delivery: boolean; confirmed_at: string;
  category: { name_bg: string } | null; listing_photos: { storage_path: string; sort: number }[];
};
const photoUrl = (path: string) => supabase!.storage.from('listing-photos').getPublicUrl(path).data.publicUrl;
const inOrder = (r: Row) => [...r.listing_photos].sort((a, b) => a.sort - b.sort);

function FarmListings({ farm }: { farm: MyFarm }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<EditableListing | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    let cancelled = false;
    supabase!.from('listings')
      .select('id,title,description,price_cents,unit,min_quantity,wholesale,availability,offers_delivery,confirmed_at,category:categories(name_bg),listing_photos(storage_path,sort)')
      .eq('farm_id', farm.id).order('created_at', { ascending: false })
      .then(({ data, error: failed }) => {
        if (cancelled) return;
        if (failed) setError(authMessage(failed));
        setRows((data ?? []) as unknown as Row[]);
        setNow(Date.now());
      });
    return () => { cancelled = true; };
  }, [farm.id, version]);

  async function change(id: string, patch: Partial<Row>) {
    setError('');
    const { error: failed } = await supabase!.from('listings').update(patch).eq('id', id);
    if (failed) setError(authMessage(failed));
    reload();
  }
  async function remove(row: Row) {
    setDeleting(null); setError('');
    const paths = row.listing_photos.map((p) => p.storage_path);
    const { error: failed } = await supabase!.from('listings').delete().eq('id', row.id);
    if (failed) { setError(authMessage(failed)); return; }
    if (paths.length) await supabase!.storage.from('listing-photos').remove(paths);
    reload();
  }
  const edit = (r: Row) => setEditing({
    id: r.id,
    form: {
      title: r.title, category: r.category?.name_bg ?? emptyListing.category, description: r.description,
      price: (r.price_cents / 100).toFixed(2).replace('.', ','), unit: r.unit, minimum: String(r.min_quantity).replace('.', ','),
      wholesale: r.wholesale, availability: r.availability, delivery: r.offers_delivery,
    },
    photos: inOrder(r).map((p) => ({ uri: photoUrl(p.storage_path), path: p.storage_path, mime: 'image/jpeg' })),
  });
  const note = farmNote(farm);

  return <>
    <View style={s.farm}>
      <Text accessibilityRole="header" style={text.producer}>{farm.name}</Text>
      <Text style={text.secondary}>{farm.settlement}, {farm.role === 'owner' ? 'собственик' : 'член'}</Text>
    </View>
    {note && <Text style={s.state}>{note}</Text>}
    {!!error && <Text style={[text.error, { padding: 16 }]} accessibilityLiveRegion="polite">{error}</Text>}
    {!rows ? <ActivityIndicator color={c.green}/> : !rows.length ? <Text style={[text.body, { padding: 16 }]}>Още нямаш обяви. Добави първата си продукция.</Text>
      : rows.map((r) => {
        const days = daysSince(r.confirmed_at, now);
        const stale = days >= VISIBLE_DAYS;
        const first = inOrder(r)[0];
        return <View key={r.id} style={s.listing}>
          <View style={s.top}>
            <ProductPhoto item={{ photo: '', photoUrl: first && photoUrl(first.storage_path) }} style={s.thumb}/>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={text.strong}>{r.title}</Text>
              <Text style={text.body}>{money(r.price_cents)}/{r.unit}{r.wholesale ? ', на едро' : ''}</Text>
              <Text style={[text.caption, (stale || r.availability === 'paused') && { color: c.danger }]}>
                {availabilityNames[r.availability]}, {stale ? 'скрита: потвърди я' : days === 0 ? 'потвърдена днес' : days === 1 ? 'потвърдена вчера' : `потвърдена преди ${days} дни`}
              </Text>
            </View>
          </View>
          <View style={s.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Редактирай ${r.title}`} style={s.action} onPress={() => edit(r)}><Text style={text.link}>Редактирай</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Потвърди ${r.title}`} style={s.action} onPress={() => change(r.id, { availability: r.availability })}><Text style={text.link}>Потвърди</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`${r.availability === 'paused' ? 'Пусни' : 'Пауза'} ${r.title}`} style={s.action}
              onPress={() => change(r.id, { availability: r.availability === 'paused' ? 'available' : 'paused' })}>
              <Text style={text.link}>{r.availability === 'paused' ? 'Пусни' : 'Пауза'}</Text></Pressable>
            {deleting === r.id
              ? <Pressable accessibilityRole="button" accessibilityLabel={`Изтрий завинаги ${r.title}`} style={s.action} onPress={() => remove(r)}><Text style={text.danger}>Изтрий завинаги</Text></Pressable>
              : <Pressable accessibilityRole="button" accessibilityLabel={`Изтрий ${r.title}`} style={s.action} onPress={() => setDeleting(r.id)}><Text style={text.danger}>Изтрий</Text></Pressable>}
          </View>
        </View>;
      })}
    {editing && <Modal animationType="slide" onRequestClose={() => setEditing(null)}>
      <ListingEditor farmId={farm.id} listing={editing} close={() => { setEditing(null); reload(); }} saved={() => { setEditing(null); reload(); }}/>
    </Modal>}
  </>;
}

const s = StyleSheet.create({
  notice: { gap: 10, padding: 16, borderBottomWidth: 1, borderColor: c.border },
  farm: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, gap: 2 },
  state: { ...text.body, padding: 16, backgroundColor: c.sage },
  listing: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4, borderBottomWidth: 1, borderColor: c.border },
  top: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 72, height: 72 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 },
  action: { minHeight: 48, justifyContent: 'center' },
});
