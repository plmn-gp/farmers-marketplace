import { useReducedMotion } from './use-reduced-motion';
import { provinceAt } from '../lib/interaction';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { provinces, provinceBorders } from '../data/regions';
import { regionFill, regionBorder } from '../lib/map-style';
import { baseStyle, buildPins, cameraBounds, MapControls, mapPadding, offlineStyle, PinFace } from './map-shared';
import type { MapPanelProps } from './map-panel.types';

export default function MapPanel(p:MapPanelProps) {
  const compact=p.compact;
  const [initialCamera]=useState(()=>p.getCamera?.());
  const [offline,setOffline]=useState(false);
  const reduced=useReducedMotion();
  const camera=useRef<CameraRef>(null);
  const [initialView]=useState(()=>initialCamera?{center:initialCamera.center,zoom:initialCamera.zoom}:{bounds:cameraBounds(p.scope),padding:mapPadding(compact)});
  const fittedScope=useRef(initialCamera?p.scope:undefined);
  const bounds=useRef(cameraBounds(p.scope));
  const [zoom,setZoom]=useState(initialCamera?.zoom??5);
  const [overview,setOverview]=useState(initialCamera?.overview??5);
  const [movedScope,setMoved]=useState<MapPanelProps["scope"]|undefined>(initialCamera?.moved?p.scope:undefined);
  const moved=movedScope===p.scope;
  const [size,setSize]=useState('');
  const [ready,setReady]=useState(false);
  const manual=useRef(initialCamera?.moved??false);
  const code=p.scope.kind==='region'?p.scope.code:'';
  useEffect(()=>{
    if (!ready || !size || fittedScope.current===p.scope) return;
    fittedScope.current=p.scope;
    manual.current=false;
    if (p.scope.kind!=='area') camera.current?.fitBounds(cameraBounds(p.scope),{padding:mapPadding(compact),duration:reduced?0:500});
  },[p.scope,size,ready,reduced,compact]);
  useEffect(()=>{
    if(offline||ready)return;
    const timer=setTimeout(()=>setOffline(true),15000);
    return ()=>clearTimeout(timer);
  },[offline,ready]);
  const pins=buildPins(p,zoom,overview,offline);
  return <View style={{flex:1,overflow:'hidden'}} onLayout={e=>{
    const {width,height}=e.nativeEvent.layout;
    setSize(width+'x'+height);
  }}>
    <Map androidView="texture" dragPan touchZoom doubleTapZoom style={{flex:1}} mapStyle={offline?offlineStyle:baseStyle} logo={false} compass={false} touchPitch={false} touchRotate={false}
      onPress={e=>{
        if(p.scope.kind==='near'||p.scope.kind==='area')return;
        const hit=provinceAt(e.nativeEvent.lngLat,provinces);
        if(hit && hit!==code)p.onSelectRegion(hit);
      }}
      onDidFailLoadingMap={()=>setOffline(true)}
      onDidFinishLoadingMap={()=>setReady(true)}
      onRegionIsChanging={({nativeEvent:e})=>{
        bounds.current=e.bounds;
        const next=Math.floor(e.zoom*2)/2;
        setZoom(current=>current===next?current:next);
      }}
      onRegionDidChange={({nativeEvent:e})=>{
        bounds.current=e.bounds;
        setZoom(e.zoom);
        if(e.userInteraction||manual.current){setMoved(p.scope);manual.current=true}
        else if(p.scope.kind==='country')setOverview(e.zoom);
        p.onCameraChange?.({center:e.center,zoom:e.zoom,overview:p.scope.kind==='country'&&!manual.current?e.zoom:overview,moved:manual.current});
      }}>
      <Camera ref={camera} initialViewState={initialView} minZoom={3} maxZoom={15}/>
      <GeoJSONSource id="regions" data={provinces}>
        <Layer id="land-area" type="fill" paint={regionFill(code)}/>
      </GeoJSONSource>
      <GeoJSONSource id="region-borders" data={provinceBorders}>
        <Layer id="border" type="line" paint={regionBorder(code)}/>
      </GeoJSONSource>
      {/* Draw the search origin below the interactive markers so it cannot take their taps. */}
      {p.scope.kind==='near'&&<GeoJSONSource id="search-origin" data={{type:'Feature',properties:{},geometry:{type:'Point',coordinates:p.scope.center}}}>
        <Layer id="origin-ring" type="circle" paint={{'circle-color':'#D6E8F7','circle-radius':6,'circle-stroke-width':2,'circle-stroke-color':'#417DB2'}}/>
      </GeoJSONSource>}
      {pins.filter(pin=>!pin.center).map(pin=><Marker key={pin.id} lngLat={pin.point} accessibilityLabel={pin.label} onPress={event=>{
        event.stopPropagation();
        if (pin.cluster) {
          manual.current=true;
          camera.current?.easeTo({center:pin.point,zoom:zoom+1.6,duration:reduced?0:350});
        } else pin.press?.();
      }}>
        <View pointerEvents="none" style={{minWidth:48,minHeight:48,padding:pin.count===undefined?15:10,alignItems:'center',justifyContent:'center'}}><PinFace pin={pin} zoom={zoom}/></View>
      </Marker>)}
    </Map>
    <MapControls p={p} offline={offline} moved={moved} zoomBy={delta=>{
      if (!ready) return;
      manual.current=true;camera.current?.zoomTo(zoom+delta,{duration:reduced?0:250});
    }} search={()=>p.onSearch(bounds.current)}/>
  </View>;
}
