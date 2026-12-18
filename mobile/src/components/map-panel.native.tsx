import { useReducedMotion } from './use-reduced-motion';
import { provinceAt } from '../lib/interaction';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { provinces } from '../data/regions';
import { color } from '../theme';
import { baseStyle, buildPins, cameraBounds, MapControls, mapPadding, PinFace } from './map-shared';
import type { MapPanelProps } from './map-panel.types';

export default function MapPanel(p:MapPanelProps) {
  const compact=p.compact;
  const reduced=useReducedMotion();
  const camera=useRef<CameraRef>(null);
  const bounds=useRef(cameraBounds(p.scope));
  const [zoom,setZoom]=useState(5);
  const [overview,setOverview]=useState(5);
  const [movedScope,setMoved]=useState<MapPanelProps["scope"]>();
  const moved=movedScope===p.scope;
  const [size,setSize]=useState('');
  const [ready,setReady]=useState(false);
  const manual=useRef(false);
  const code=p.scope.kind==='region'?p.scope.code:'';
  useEffect(()=>{
    if (!ready || !size) return;
    manual.current=false;
    if (p.scope.kind!=='area') camera.current?.fitBounds(cameraBounds(p.scope),{padding:mapPadding(compact),duration:reduced?0:500});
  },[p.scope,size,ready,reduced,compact]);
  const pins=buildPins(p,zoom,overview);
  return <View style={{flex:1,overflow:'hidden'}} onLayout={e=>{
    const {width,height}=e.nativeEvent.layout;
    setSize(width+'x'+height);
  }}>
    <Map style={{flex:1}} mapStyle={baseStyle} logo={false} compass={false} touchPitch={false} touchRotate={false}
      onPress={e=>{
        if(p.scope.kind==='near'||p.scope.kind==='area')return;
        const hit=provinceAt(e.nativeEvent.lngLat,provinces);
        if(hit && hit!==code)p.onSelectRegion(hit);
      }}
      onDidFinishLoadingMap={()=>setReady(true)}
      onRegionDidChange={({nativeEvent:e})=>{
        bounds.current=e.bounds;
        setZoom(e.zoom);
        if(e.userInteraction||manual.current){setMoved(p.scope);manual.current=true}
        else if(p.scope.kind==='country')setOverview(e.zoom);
      }}>
      <Camera ref={camera} initialViewState={{bounds:cameraBounds(p.scope),padding:mapPadding(compact)}} minZoom={3} maxZoom={15}/>
      <GeoJSONSource id="regions" data={provinces}>
        <Layer id="land-area" type="fill" paint={{'fill-color':['case',['==',['get','code'],code],'#E8B875',color.sage],
          'fill-opacity':['case',['==',['get','code'],code],0.78,code?0.46:0.94]}}/>
        <Layer id="border" type="line" paint={{'line-color':['case',['==',['get','code'],code],color.green,'#A9BCA2'],
          'line-width':['case',['==',['get','code'],code],2.4,1.1]}}/>
      </GeoJSONSource>
      {/* Draw the search origin below the interactive markers so it cannot take their taps. */}
      {p.scope.kind==='near'&&<GeoJSONSource id="search-origin" data={{type:'Feature',properties:{},geometry:{type:'Point',coordinates:p.scope.center}}}>
        <Layer id="origin-ring" type="circle" paint={{'circle-color':'#D6E8F7','circle-radius':20,'circle-stroke-width':3,'circle-stroke-color':'#417DB2'}}/>
      </GeoJSONSource>}
      {pins.filter(pin=>!pin.center).map(pin=><Marker key={pin.id} lngLat={pin.point} accessibilityLabel={pin.label} onPress={event=>{
        event.stopPropagation();
        if (pin.cluster) {
          manual.current=true;
          camera.current?.easeTo({center:pin.point,zoom:zoom+1.6,duration:reduced?0:350});
        } else pin.press?.();
      }}>
        <View pointerEvents="none" style={pin.id.startsWith("BG-")?undefined:{padding:6}}><PinFace pin={pin} zoom={zoom}/></View>
      </Marker>)}
    </Map>
    <MapControls p={p} moved={moved} zoomBy={delta=>{
      if (!ready) return;
      manual.current=true;camera.current?.zoomTo(zoom+delta,{duration:reduced?0:250});
    }} search={()=>p.onSearch(bounds.current)}/>
  </View>;
}
