// Карта: the map fills the screen under the search box; the results sit in a draggable sheet.
import { memo, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { producerHref, useMarketplace } from '../lib/market-context';
import type { Scope } from '../lib/discovery';
import type { Discovery } from '../lib/use-discovery';
import { color as c, text } from '../theme';
import { SearchBox } from './filters';
import { ChevronRight } from './icons';
import MapView from './map-panel';
import type { MapPanelProps } from './map-panel.types';
import { scopeName } from './map-shared';
import { CatalogueNotice } from './market';
import { ProductPhoto } from './photo';
import { kilometres } from './product-grid';
import { ResultsSheet, sheetStops } from './results-sheet';
import { Pressable } from './touch';
import { Button, Empty } from './ui';

const MapPanel = memo(MapView);
export type MapState = { step: number; selected?: string };
export const mapAtRest: MapState = { step: 0 };

export function MapTab({ d, state, setState, choose, openFilters, openPlaces }:
  { d: Discovery; state: MapState; setState: (s: MapState) => void; choose: (s: Scope) => void; openFilters: () => void; openPlaces: (nearby: boolean) => void }) {
  const { examples, source } = useMarketplace();
  const wide = useWindowDimensions().width >= 980;
  const [height, setHeight] = useState(0);
  const { sellers, listings, scope } = d;
  const active = sellers.find((f) => f.id === state.selected);
  const rows = active ? [active, ...sellers.filter((f) => f !== active)] : sellers;
  const actions = useMemo<Pick<MapPanelProps, 'onSelectRegion' | 'onSelectFarmer' | 'onNearby' | 'onSearch' | 'onReset'>>(() => ({
    onSelectRegion: (code) => choose({ kind: 'region', code }),
    onSelectFarmer: (id) => setState({ step: 1, selected: id }),
    onNearby: () => openPlaces(true),
    onSearch: (bounds) => choose({ kind: 'area', bounds }),
    onReset: () => choose({ kind: 'country' }),
  }), [choose, setState, openPlaces]);
  // Fully open, the sheet hides the map, so the camera keeps the half-open framing.
  const bottom = wide || !height ? 0 : sheetStops(height)[Math.min(state.step, 1)];
  return <View style={[s.fill, wide && { flexDirection: 'row-reverse' }]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
    <View style={s.fill}>
      {height > 0 && <MapPanel scope={scope} farmers={sellers} counts={d.counts} selectedId={active?.id} bottom={bottom} {...actions}/>}
      <View style={s.search} pointerEvents="box-none">
        <SearchBox d={d} placeholder="Продукт, ферма или място" openFilters={openFilters} floating/>
        {(source === 'loading' || source === 'offline') && <View style={s.notice}><CatalogueNotice/></View>}
      </View>
    </View>
    <ResultsSheet count={sellers.length} examples={examples} step={state.step} setStep={(step) => setState({ ...state, step })} height={height} wide={wide}
      title={scopeName(scope)} reset={scope.kind === 'country' ? undefined : () => choose({ kind: 'country' })}>
      <FlatList data={rows} key={active?.id} style={s.fill} keyExtractor={(f) => f.id} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={source === 'live' || source === 'fixtures' ? <View>
          <Empty title="Няма намерени производители" body={scope.kind === 'near' ? 'Увеличи радиуса или избери друго място.' : 'Промени филтрите или провери в съседна област.'}
            action="Промени района" onPress={() => openPlaces(scope.kind === 'near')}/>
          <Button tone="plain" label="Изчисти търсенето и филтрите" onPress={() => { d.clear(); choose({ kind: 'country' }); }} style={s.clear}/>
        </View> : undefined}
        renderItem={({ item: f }) => {
          const own = listings.filter((p) => p.seller === f);
          const photo = own.find((p) => p.photoUrl || p.photo);
          const selected = f === active;
          return <Pressable accessibilityRole="button" accessibilityState={{ selected }} style={[s.row, selected && s.selected]} onPress={() => router.push(producerHref(f, d.applied))}>
            <ProductPhoto item={photo} style={s.photo}/>
            <View style={s.copy}>
              <Text style={[text.strong, { fontSize: 17 }]}>{f.name}</Text>
              <Text style={text.caption}>{[f.location, kilometres(scope, f)].filter(Boolean).join(', ')}</Text>
              <Text style={s.products}>{[...new Set(own.map((p) => p.name))].map((name, i) => (i ? name.toLocaleLowerCase('bg') : name)).join(', ')}</Text>
              {selected && !own.some((p) => p.available) && <Text style={[text.caption, { color: c.danger }]}>Изчерпано</Text>}
            </View>
            <ChevronRight size={20} color={c.green}/>
          </Pressable>;
        }}/>
    </ResultsSheet>
  </View>;
}

const s = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  search: { position: 'absolute', top: 14, left: 16, right: 16, maxWidth: 590, gap: 8 },
  notice: { backgroundColor: c.cream, borderRadius: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderColor: c.border },
  selected: { backgroundColor: c.white, borderLeftWidth: 4, borderLeftColor: c.orange, paddingLeft: 12 },
  photo: { width: 64, height: 64 },
  copy: { flex: 1, gap: 2 },
  products: { ...text.strong, fontFamily: 'InterMedium', fontSize: 15, color: c.green },
  clear: { marginHorizontal: 40, marginBottom: 24 },
});
