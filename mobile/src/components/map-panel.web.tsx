import { provinceAt } from '../lib/interaction';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import type { Map as GLMap } from 'maplibre-gl';
import { provinces } from '../data/regions';
import { baseStyle, buildPins, cameraBounds, MapControls, mapPadding, PinFace } from './map-shared';
import type { MapPanelProps } from './map-panel.types';
import type { Point } from '../lib/discovery';
import {color} from '../theme';
import 'maplibre-gl/dist/maplibre-gl.css';

function highlight(map:GLMap,p:MapPanelProps){
  if (!map.getLayer('land-area')) return;
  const code=p.scope.kind==='region'?p.scope.code:'';
  map.setPaintProperty('land-area','fill-color',['case',['==',['get','code'],code],'#E8B875',color.sage]);
  map.setPaintProperty('land-area','fill-opacity',['case',['==',['get','code'],code],0.78,code?0.46:0.94]);
  map.setPaintProperty('border','line-color',['case',['==',['get','code'],code],color.green,'#A9BCA2']);
  map.setPaintProperty('border','line-width',['case',['==',['get','code'],code],2.4,1.1]);
}

export default function MapPanel(p:MapPanelProps) {
  const host=useRef<HTMLDivElement>(null);
  const mapRef=useRef<GLMap|null>(null);
  const latest=useRef(p);
  const [movedScope,setMoved]=useState<MapPanelProps["scope"]>();
  const moved=movedScope===p.scope;
  const [view,setView]=useState({zoom:0,overview:0});
  const markers=useRef(new Map<string,{el:HTMLButtonElement;point:Point}>());
  useEffect(()=>{latest.current=p},[p]);
  useEffect(()=>{
    let cancelled=false;
    let watcher:ResizeObserver|undefined;
    async function init(){
      const {Map:MapLibreMap,setWorkerUrl}=await import('maplibre-gl');
      setWorkerUrl(new URL('/maplibre-gl-worker.js', window.location.origin).href);
      if(cancelled||!host.current)return;
      const map=new MapLibreMap({container:host.current,style:baseStyle,bounds:cameraBounds(latest.current.scope),
        fitBoundsOptions:{padding:mapPadding(latest.current.compact)},minZoom:3,maxZoom:15,dragRotate:false,pitchWithRotate:false,renderWorldCopies:false,
        attributionControl:{compact:true}});
      mapRef.current=map;
      map.touchZoomRotate.disableRotation();
      function position(){
        markers.current.forEach(({el,point})=>{
          const {x,y}=map.project(point);
          el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
        });
      }
      function update(){
        const overview=map.cameraForBounds(cameraBounds({kind:'country'}),{padding:mapPadding(latest.current.compact)})?.zoom??6;
        setView({zoom:map.getZoom(),overview});
        position();
      }
      map.on('move',position);
      map.on('moveend',update);
      map.on('movestart',e=>{if(e.originalEvent)setMoved(latest.current.scope)});
      map.on('dragstart',()=>setMoved(latest.current.scope));
      map.on('load',()=>{
        map.addSource('regions',{type:'geojson',data:provinces});
        map.addLayer({id:'land-area',type:'fill',source:'regions'});
        map.addLayer({id:'border',type:'line',source:'regions'});
        highlight(map,latest.current);
        map.on('click',e=>{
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
        map.fitBounds(cameraBounds(latest.current.scope),{padding:mapPadding(latest.current.compact),duration:0});
        update();
      });
      watcher.observe(host.current);
    }
    void init();
    return ()=>{cancelled=true;watcher?.disconnect();mapRef.current?.remove();mapRef.current=null};
  },[]);
  useEffect(()=>{
    const map=mapRef.current;
    if(!map)return;
    highlight(map,latest.current);
    if(p.scope.kind!=='area')map.fitBounds(cameraBounds(p.scope),{padding:mapPadding(latest.current.compact),duration:440});
  },[p.scope]);

  const pins=buildPins(p,view.zoom,view.overview);
  return <View style={{flex:1,overflow:'hidden',backgroundColor:color.sage}}>
    <div inert={p.compact} ref={host} style={{position:'absolute',inset:0}} aria-label="Интерактивна карта на България"/>
    {view.zoom>0&&pins.map(pin=><button type="button" inert={p.compact} key={pin.id} aria-label={pin.label} title={pin.label}
      ref={el=>{
        const map=mapRef.current;
        if(!el||!map){markers.current.delete(pin.id);return}
        markers.current.set(pin.id,{el,point:pin.point});
        const {x,y}=map.project(pin.point);
        el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
      }}
      onClick={pin.cluster?()=>{mapRef.current?.easeTo({center:pin.point,zoom:view.zoom+1.6,duration:350});setMoved(p.scope)}:pin.press} style={{position:'absolute',top:0,left:0,cursor:'pointer',padding:pin.id.startsWith('BG-')?0:6,border:0,background:'transparent',
        pointerEvents:pin.press?'auto':'none'}}>
      <PinFace pin={pin} zoom={view.zoom}/>
    </button>)}
    <MapControls p={p} moved={moved} zoomBy={delta=>{mapRef.current?.zoomTo(view.zoom+delta,{duration:300});setMoved(latest.current.scope)}}
      search={()=>{
        const b=mapRef.current?.getBounds();
        if(b)p.onSearch([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()]);
      }}/>
  </View>;
}
