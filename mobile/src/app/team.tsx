import { ActivityIndicator, ScrollView } from 'react-native';
import { TeamPanel } from '../components/team';
import { Empty, Page } from '../components/ui';
import { useSession } from '../lib/use-session';
import { useTeam } from '../lib/use-team';
import { color as c } from '../theme';

export default function TeamScreen() {
  const { session, ready: signedInKnown } = useSession();
  const { ready, team } = useTeam();
  return <Page title="Екип">
    {team ? <ScrollView keyboardShouldPersistTaps="handled"><TeamPanel/></ScrollView>
      : !signedInKnown || (session && !ready) ? <ActivityIndicator color={c.green} style={{ marginTop: 40 }}/>
      : <Empty title="Този екран е само за екипа"/>}
  </Page>;
}
