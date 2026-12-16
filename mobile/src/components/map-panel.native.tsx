import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import type { FeatureCollection, Point } from 'geojson';
import { provinces } from '../data/regions';
import type { MapPanelProps } from './map-panel.types';

const initialView = { bounds: [22.2, 41.22, 28.7, 44.25] as [number, number, number, number], padding: {top:18,right:18,bottom:18,left:18} };
const offlineStyle = {version: 8 as const, sources: {}, layers: [{id:'background',type:'background' as const,paint:{'background-color':'#e6ede7'}}]};
// Optional production basemap provider. The default renders accurate administrative outlines offline.
const mapStyle = process.env.EXPO_PUBLIC_MAP_STYLE_URL || offlineStyle;

export default function MapPanel({ selectedRegion, farmers, onSelectRegion, onSelectFarmer }: MapPanelProps) {
  const camera = useRef<CameraRef>(null);
  const farmerPoints = useMemo<FeatureCollection<Point, {id:string}>>(() => ({
    type:'FeatureCollection', features: farmers.map(f => ({type:'Feature', id:f.id, properties:{id:f.id}, geometry:{type:'Point',coordinates:f.coordinates}}))
  }), [farmers]);
  return <View style={styles.wrapper}>
    <Map style={styles.map} mapStyle={mapStyle} logo={false} compass={false} touchPitch={false} touchRotate={false}>
      <Camera ref={camera} initialViewState={initialView} minZoom={4} maxZoom={15} />
      <GeoJSONSource id="regions" data={provinces} onPress={(event) => {
        const code = event.nativeEvent.features[0]?.properties?.code;
        if(typeof code === 'string') { event.stopPropagation(); onSelectRegion(code); }
      }}>
        <Layer id="region-fill" type="fill" paint={{ 'fill-color':['case',['==',['get','code'],selectedRegion ?? ''],'#83ad70','#c7dabd'],'fill-opacity':0.82 }} />
        <Layer id="region-outline" type="line" paint={{'line-color':'#72936d','line-width':1.2}} />
      </GeoJSONSource>
      <GeoJSONSource id="farmers" data={farmerPoints} onPress={(event) => {
        const id = event.nativeEvent.features[0]?.properties?.id;
        if(typeof id === 'string') { event.stopPropagation(); onSelectFarmer(id); }
      }}>
        <Layer id="farmer-points" type="circle" paint={{'circle-color':'#275e3a','circle-radius':6.5,'circle-stroke-color':'white','circle-stroke-width':2}} />
      </GeoJSONSource>
    </Map>
    <Pressable accessibilityRole="button" accessibilityLabel="Покажи цяла България" style={styles.reset} onPress={() => camera.current?.fitBounds(initialView.bounds,{padding:initialView.padding,duration:450})}>
      <Text style={styles.resetText}>Цяла България</Text>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({wrapper:{height:278,backgroundColor:'#e6ede7',position:'relative'},map:{flex:1},reset:{position:'absolute',top:12,right:12,backgroundColor:'#fff',paddingHorizontal:12,paddingVertical:9,borderRadius:18},resetText:{fontSize:12,fontWeight:'600',color:'#214c35'}});
