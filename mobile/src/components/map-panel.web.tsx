import { useEffect, useRef } from 'react';
import type { Map as GLMap, GeoJSONSource, StyleSpecification } from 'maplibre-gl';
import type { FeatureCollection, Point } from 'geojson';
import { provinces } from '../data/regions';
import type { MapPanelProps } from './map-panel.types';
import 'maplibre-gl/dist/maplibre-gl.css';

const bounds: [[number, number],[number,number]] = [[22.2,41.22],[28.7,44.25]];
const offlineStyle: StyleSpecification = {version:8,sources:{},layers:[{id:'background',type:'background',paint:{'background-color':'#e6ede7'}}]};
function points(farmers: MapPanelProps['farmers']): FeatureCollection<Point, {id:string}> {
  return {type:'FeatureCollection',features:farmers.map(f=>({type:'Feature',id:f.id,properties:{id:f.id},geometry:{type:'Point',coordinates:f.coordinates}}))};
}
export default function MapPanel(props:MapPanelProps) {
  const host=useRef<HTMLDivElement>(null);
  const mapRef=useRef<GLMap|null>(null);
  const latest=useRef(props);
  useEffect(() => { latest.current = props; }, [props]);
  useEffect(()=>{
    let cancelled=false;
    async function init() {
      const {Map:MapLibreMap}=await import('maplibre-gl');
      if(cancelled || !host.current) return;
      const map=new MapLibreMap({container:host.current,style:process.env.EXPO_PUBLIC_MAP_STYLE_URL || offlineStyle,bounds,fitBoundsOptions:{padding:18},minZoom:4,maxZoom:15,dragRotate:false,pitchWithRotate:false,attributionControl:{compact:true}});
      mapRef.current=map;
      map.on('load',()=>{
        map.addSource('regions',{type:'geojson',data:provinces});
        map.addLayer({id:'region-fill',type:'fill',source:'regions',paint:{'fill-color':['case',['==',['get','code'],latest.current.selectedRegion ?? ''],'#83ad70','#c7dabd'],'fill-opacity':0.82}});
        map.addLayer({id:'region-outline',type:'line',source:'regions',paint:{'line-color':'#72936d','line-width':1.2}});
        map.addSource('farmers',{type:'geojson',data:points(latest.current.farmers)});
        map.addLayer({id:'farmer-points',type:'circle',source:'farmers',paint:{'circle-color':'#275e3a','circle-radius':6.5,'circle-stroke-color':'white','circle-stroke-width':2}});
        map.on('click',(event)=>{
          const farms=map.queryRenderedFeatures(event.point,{layers:['farmer-points']});
          const id=farms[0]?.properties?.id;
          if(typeof id==='string'){latest.current.onSelectFarmer(id);return;}
          const features=map.queryRenderedFeatures(event.point,{layers:['region-fill']});
          const code=features[0]?.properties?.code;
          if(typeof code==='string')latest.current.onSelectRegion(code);
        });
        for(const layer of ['farmer-points','region-fill']){
          map.on('mouseenter',layer,()=>{map.getCanvas().style.cursor='pointer';});
          map.on('mouseleave',layer,()=>{map.getCanvas().style.cursor='';});
        }
      });
    }
    void init();
    return ()=>{cancelled=true;mapRef.current?.remove();mapRef.current=null;};
  },[]);
  useEffect(()=>{
    const map=mapRef.current;
    if(map?.getLayer('region-fill')) map.setPaintProperty('region-fill','fill-color',['case',['==',['get','code'],props.selectedRegion ?? ''],'#83ad70','#c7dabd']);
    const source=map?.getSource<GeoJSONSource>('farmers');source?.setData(points(props.farmers));
  },[props.selectedRegion,props.farmers]);
  return <div style={{height:278,position:'relative',background:'#e6ede7'}}><div ref={host} style={{width:'100%',height:'100%'}} aria-label="Интерактивна карта на България"/><button style={{position:'absolute',right:12,top:12,border:0,borderRadius:18,background:'white',padding:'9px 12px',color:'#214c35',fontSize:12,fontWeight:600,cursor:'pointer'}} onClick={()=>mapRef.current?.fitBounds(bounds,{padding:18,duration:450})}>Цяла България</button></div>;
}
