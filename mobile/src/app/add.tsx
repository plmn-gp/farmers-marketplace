// Добави: a new listing straight away; first sign-in or the farm when they are missing.
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { SignIn } from '../components/account';
import { FarmSetup } from '../components/farm-setup';
import { ChevronRight } from '../components/icons';
import { ListingEditor } from '../components/listing-editor';
import { Pressable } from '../components/touch';
import { Page, goBack } from '../components/ui';
import { useMyFarms } from '../lib/use-farms';
import { useSession } from '../lib/use-session';
import { color as c, text } from '../theme';

export default function AddScreen() {
  const { session, ready, available } = useSession();
  const { farms } = useMyFarms(session?.user.id);
  const [chosen, setChosen] = useState<string>();
  const farm = farms?.length === 1 ? farms[0] : farms?.find((f) => f.id === chosen);
  if (session && farm) return <ListingEditor farmId={farm.id} wholesale={farm.sales === 'wholesale'} close={goBack} saved={() => router.replace('/listings')}/>;
  if (!available) return <Page title="Нова обява" close><Text style={s.pad}>Продажбата изисква връзка със сървъра.</Text></Page>;
  if (!ready || (session && !farms)) return <Page title="Нова обява" close><ActivityIndicator color={c.green} style={{ marginTop: 40 }}/></Page>;
  if (!session) return <Page title="Започни да продаваш" close>
    <SignIn title="Влез, за да продаваш" body="Предложи продукцията си на купувачи наблизо."/>
  </Page>;
  if (!farms!.length) return <Page title="Започни да продаваш" close>
    <FarmSetup created={(privateSaved) => router.replace({ pathname: '/listings', params: privateSaved ? {} : { notice: 'details' } })}/>
  </Page>;
  return <Page title="Нова обява" close>
    <ScrollView>
      <Text style={s.pad}>За коя ферма е обявата?</Text>
      {farms!.map((f) => <Pressable key={f.id} accessibilityRole="button" style={s.row} onPress={() => setChosen(f.id)}>
        <Text style={[text.strong, { flex: 1 }]}>{f.name}, {f.settlement}</Text><ChevronRight size={20} color={c.green}/>
      </Pressable>)}
    </ScrollView>
  </Page>;
}

const s = StyleSheet.create({
  pad: { ...text.body, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderColor: c.border },
});
