import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { provinces } from '../data/regions';
import { color } from '../theme';
import { baseStyle, buildPins, cameraBounds, MapControls, padding, PinFace } from './map-shared';
import type { MapPanelProps } from './map-panel.types';

export default function MapPanel(p:MapPanelProps) {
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
    if (p.scope.kind!=='area') camera.current?.fitBounds(cameraBounds(p.scope),{padding,duration:400});
  },[p.scope,size,ready]);
  const pins=buildPins(p,zoom,overview);
  return <View style={{flex:1,overflow:'hidden'}} onLayout={e=>{
    const {width,height}=e.nativeEvent.layout;
    setSize(width+'x'+height);
  }}>
    <Map style={{flex:1}} mapStyle={baseStyle} logo={false} compass={false} touchPitch={false} touchRotate={false}
      onDidFinishLoadingMap={()=>setReady(true)}
      onRegionDidChange={({nativeEvent:e})=>{
        bounds.current=e.bounds;
        setZoom(e.zoom);
        if(e.userInteraction||manual.current){setMoved(p.scope);manual.current=true}
        else if(p.scope.kind==='country')setOverview(e.zoom);
      }}>
      <Camera ref={camera} initialViewState={{bounds:cameraBounds(p.scope),padding}} minZoom={3} maxZoom={15}/>
      <GeoJSONSource id="regions" data={provinces} onPress={e=>{
        const hit=e.nativeEvent.features[0]?.properties?.code;
        if(typeof hit==='string'){e.stopPropagation();p.onSelectRegion(hit)}
      }}>
        <Layer id="land-area" type="fill" paint={{'fill-color':['case',['==',['get','code'],code],color.orange,color.sage],
          'fill-opacity':['case',['==',['get','code'],code],0.47,code?0.34:0.82]}}/>
        <Layer id="border" type="line" paint={{'line-color':['case',['==',['get','code'],code],'#B6641B','#80A187'],
          'line-width':['case',['==',['get','code'],code],2.4,1.1]}}/>
      </GeoJSONSource>
      {pins.map(pin=><Marker key={pin.id} lngLat={pin.point} accessibilityLabel={pin.label} onPress={pin.cluster?()=>{manual.current=true;camera.current?.easeTo({center:pin.point,zoom:zoom+1.6,duration:350})}:pin.press}>
        <PinFace pin={pin} zoom={zoom}/>
      </Marker>)}
    </Map>
    <MapControls p={p} moved={moved} zoomBy={delta=>{
      if (!ready) return;
      manual.current=true;camera.current?.zoomTo(zoom+delta,{duration:300});
    }} search={()=>p.onSearch(bounds.current)}/>
  </View>;
}
