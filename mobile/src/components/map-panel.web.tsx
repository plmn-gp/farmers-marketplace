import { useReducedMotion } from './use-reduced-motion';
import { provinceAt } from '../lib/interaction';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { createPortal } from 'react-dom';
import type { Map as GLMap } from 'maplibre-gl';
import { provinces, provinceBorders } from '../data/regions';
import { baseStyle, buildPins, cameraBounds, MapControls, mapPadding, offlineStyle, PinFace } from './map-shared';
import type { MapPanelProps } from './map-panel.types';
import type { Point } from '../lib/discovery';
import {color} from '../theme';
import {regionFill,regionBorder} from '../lib/map-style';
import 'maplibre-gl/dist/maplibre-gl.css';

function highlight(map:GLMap,p:MapPanelProps){
  if (!map.getLayer('land-area')) return;
  const code=p.scope.kind==='region'?p.scope.code:'';
  const fill=regionFill(code),border=regionBorder(code);
  map.setPaintProperty('land-area','fill-color',fill['fill-color']);
  map.setPaintProperty('land-area','fill-opacity',fill['fill-opacity']);
  map.setPaintProperty('border','line-color',border['line-color']);
  map.setPaintProperty('border','line-width',border['line-width']);
  map.setPaintProperty('border','line-opacity',border['line-opacity']);
}

export default function MapPanel(p:MapPanelProps) {
  const reduced=useReducedMotion();
  const [initialCamera]=useState(()=>p.getCamera?.());
  const [offline,setOffline]=useState(false);
  const host=useRef<HTMLDivElement>(null);
  const [markerHost,setMarkerHost]=useState<HTMLElement|null>(null);
  const mapRef=useRef<GLMap|null>(null);
  const latest=useRef(p);
  const [movedScope,setMoved]=useState<MapPanelProps["scope"]|undefined>(initialCamera?.moved?p.scope:undefined);
  const manual=useRef(initialCamera?.moved??false);
  const moved=movedScope===p.scope;
  const [view,setView]=useState({zoom:0,overview:0});
  const markers=useRef(new Map<string,{el:HTMLButtonElement;point:Point}>());
  useEffect(()=>{latest.current=p},[p]);
  useEffect(()=>{
    let cancelled=false;
    let watcher:ResizeObserver|undefined;
    let fallback:ReturnType<typeof setTimeout>|undefined;
    async function init(){
      const {Map:MapLibreMap,setWorkerUrl}=await import('maplibre-gl');
      setWorkerUrl(new URL('/maplibre-gl-worker.js', window.location.origin).href);
      if(cancelled||!host.current)return;
      const initial=latest.current.getCamera?.();
      const map=new MapLibreMap({container:host.current,style:offline?offlineStyle:baseStyle,
        ...(initial?{center:initial.center,zoom:initial.zoom}:{bounds:cameraBounds(latest.current.scope),fitBoundsOptions:{padding:mapPadding(latest.current.compact)}}),
        minZoom:3,maxZoom:15,dragRotate:false,pitchWithRotate:false,renderWorldCopies:false,
        attributionControl:{compact:true}});
      mapRef.current=map;
      setMarkerHost(map.getCanvasContainer());
      host.current.dataset.mapReady='false';
      map.on('dataloading',()=>{if(host.current)host.current.dataset.mapReady='false'});
      map.on('idle',()=>{if(host.current)host.current.dataset.mapReady='true'});
      if(!offline){
        fallback=setTimeout(()=>{if(!map.loaded())setOffline(true)},15000);
        map.on('error',event=>{if('sourceId' in event&&event.sourceId==='landscape')setOffline(true)});
      }
      map.touchZoomRotate.disableRotation();
      function position(){
        markers.current.forEach(({el,point})=>{
          const {x,y}=map.project(point);
          el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
        });
      }
      function update(){
        if(host.current)host.current.dataset.mapZoom=String(map.getZoom());
        const overview=map.cameraForBounds(cameraBounds({kind:'country'}),{padding:mapPadding(latest.current.compact)})?.zoom??6;
        setView({zoom:map.getZoom(),overview});
        latest.current.onCameraChange?.({center:map.getCenter().toArray(),zoom:map.getZoom(),overview,moved:manual.current});
        position();
      }
      map.on('move',position);
      map.on('zoom',()=>{
        const zoom=Math.floor(map.getZoom()*2)/2;
        setView(current=>current.zoom===zoom?current:{...current,zoom});
      });
      map.on('moveend',update);
      map.on('movestart',e=>{if(host.current)host.current.dataset.mapReady='false';if(e.originalEvent){manual.current=true;setMoved(latest.current.scope)}});
      map.on('dragstart',()=>{manual.current=true;setMoved(latest.current.scope)});
      map.on('load',()=>{
        clearTimeout(fallback);
        map.addSource('regions',{type:'geojson',data:provinces});
        map.addLayer({id:'land-area',type:'fill',source:'regions'},map.getStyle().layers?.find(layer=>layer.type==='symbol')?.id);
        map.addSource('region-borders',{type:'geojson',data:provinceBorders});
        map.addLayer({id:'border',type:'line',source:'region-borders'});
        highlight(map,latest.current);
        map.on('click',e=>{
          if((e.originalEvent.target as HTMLElement)?.closest('button'))return;
          const scope=latest.current.scope;
          if(scope.kind==='area'||scope.kind==='near')return;
          const code=provinceAt([e.lngLat.lng,e.lngLat.lat],provinces);
          if(code && (scope.kind!=='region'||scope.code!==code))latest.current.onSelectRegion(code);
        });
        map.on('mouseenter','land-area',()=>map.getCanvas().style.cursor='pointer');
        map.on('mouseleave','land-area',()=>map.getCanvas().style.cursor='');
        update();
      });
      watcher=new ResizeObserver(()=>{
        map.resize();
        update();
      });
      watcher.observe(host.current);
    }
    void init();
    return ()=>{cancelled=true;clearTimeout(fallback);watcher?.disconnect();mapRef.current?.remove();mapRef.current=null};
  },[offline]);
  useEffect(()=>{
    const map=mapRef.current;
    if(!map)return;
    manual.current=false;
    highlight(map,latest.current);
    if(p.scope.kind!=='area')map.fitBounds(cameraBounds(p.scope),{padding:mapPadding(latest.current.compact),duration:reduced?0:440});
  },[p.scope,reduced]);

  const pins=buildPins(p,view.zoom,view.overview,offline);
  return <View style={{flex:1,overflow:'hidden',backgroundColor:color.sage}}>
    <div data-map-mode={offline?'offline':'landscape'} ref={host} style={{position:'absolute',inset:0}} aria-label="Интерактивна карта на България"/>
    {view.zoom>0&&markerHost&&createPortal(pins.map(pin=><button type="button" key={pin.id} tabIndex={pin.center?-1:0} aria-hidden={pin.center||undefined} aria-label={pin.label} title={pin.label}
      ref={el=>{
        const map=mapRef.current;
        if(!el||!map){markers.current.delete(pin.id);return}
        markers.current.set(pin.id,{el,point:pin.point});
        const {x,y}=map.project(pin.point);
        el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
      }}
      onClick={pin.cluster?()=>{manual.current=true;mapRef.current?.easeTo({center:pin.point,zoom:view.zoom+1.6,duration:reduced?0:350});setMoved(p.scope)}:pin.press} style={{position:'absolute',top:0,left:0,cursor:'pointer',width:48,height:48,padding:0,display:'flex',alignItems:'center',justifyContent:'center',boxSizing:'border-box',border:0,background:'transparent',
        pointerEvents:pin.press?'auto':'none'}}>
      <PinFace pin={pin} zoom={view.zoom}/>
    </button>),markerHost)}
    <MapControls p={p} offline={offline} moved={moved} zoomBy={delta=>{manual.current=true;mapRef.current?.zoomTo(mapRef.current.getZoom()+delta,{duration:reduced?0:300});setMoved(latest.current.scope)}}
      search={()=>{
        const b=mapRef.current?.getBounds();
        if(b)p.onSearch([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()]);
      }}/>
  </View>;
}
