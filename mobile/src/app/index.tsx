// The five tabs. Everything opened from them is a screen of its own in this folder.
import { useCallback, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar } from '../components/bottom-bar';
import { Filters } from '../components/filters';
import { mapAtRest, MapTab, type MapState } from '../components/map-tab';
import { MarketTab } from '../components/market';
import { Places } from '../components/places';
import { ProfileTab } from '../components/profile';
import { RequestsTab } from '../components/requests';
import type { Scope } from '../lib/discovery';
import { useMarketplace } from '../lib/market-context';
import { tabFor } from '../lib/navigation';
import { useDiscovery } from '../lib/use-discovery';
import { color as c } from '../theme';

export default function HomeScreen() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  const tab = tabFor(page);
  const { market } = useMarketplace();
  const d = useDiscovery();
  const [filters, setFilters] = useState(false);
  const [places, setPlaces] = useState<'nearby' | 'regions' | null>(null);
  const [map, setMap] = useState<MapState>(mapAtRest);
  const { choose: chooseScope, clear, searching, scope } = d;

  const choose = useCallback((next: Scope) => {
    chooseScope(next); setPlaces(null); setMap({ step: next.kind === 'country' ? 0 : 1 });
  }, [chooseScope]);
  const openPlaces = useCallback((nearby: boolean) => setPlaces(nearby ? 'nearby' : 'regions'), []);
  const openFilters = useCallback(() => setFilters(true), []);

  // Android back: undo the last narrowing first, then return to the market, then leave the app.
  useFocusEffect(useCallback(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'Карта' && (map.step > 0 || map.selected)) { setMap(mapAtRest); return true; }
      if (tab === 'Карта' && scope.kind !== 'country') { choose({ kind: 'country' }); return true; }
      if (tab !== 'Пазар') { router.setParams({ page: 'Пазар' }); return true; }
      if (searching) { clear(); return true; }
      if (scope.kind !== 'country') { choose({ kind: 'country' }); return true; }
      return false;
    });
    return () => listener.remove();
  }, [tab, map, scope, searching, choose, clear]));

  if (tab === 'Добави') return <Redirect href="/add"/>;
  return <SafeAreaView style={s.safe}>
    <View style={[s.content, tab !== 'Карта' && s.column]}>
      {tab === 'Пазар' ? <MarketTab d={d} openFilters={openFilters} openPlaces={openPlaces}/>
        : tab === 'Карта' ? <MapTab d={d} state={map} setState={setMap} choose={choose} openFilters={openFilters} openPlaces={openPlaces}/>
        : tab === 'Заявки' ? <RequestsTab/> : <ProfileTab/>}
    </View>
    <BottomBar current={tab}/>
    {filters && <Filters d={d} products={tab === 'Пазар'} close={() => setFilters(false)}/>}
    {places && <Places nearby={places === 'nearby'} farmers={market.farmers} scope={scope} counts={d.counts} close={() => setPlaces(null)} choose={choose}/>}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, width: '100%', maxWidth: 1120, alignSelf: 'center', backgroundColor: c.cream },
  content: { flex: 1, minHeight: 0, overflow: 'hidden' },
  column: { width: '100%', maxWidth: 760, alignSelf: 'center' },
});
