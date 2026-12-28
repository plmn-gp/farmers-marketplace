import { Pressable } from './touch';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ChevronDown, Crosshair, LocateFixed, Minus, Plus, Search, Sprout, X } from './icons';
import type { FeatureCollection } from 'geojson';
import type { StyleSpecification } from 'maplibre-gl';
import { provinceBounds, regions } from '../data/regions';
import { anchors } from '../data/anchors';
import context from '../data/balkan-context.json';
import { color, font } from '../theme';
import { groupSellers, placeBounds, radialBounds, samePlace, sellerCount, type Bounds, type Point, type Scope } from '../lib/discovery';
import type { MapPanelProps } from './map-panel.types';

// Natural Earth 1:50m countries and rivers, 1:10m roads. Local data, no tile requests.
export const offlineStyle = {
  version:8,
  sources:{context:{type:'geojson',data:context as FeatureCollection}},
  layers:[
    {id:'water', type:'background', paint:{'background-color':'#CCDCD6'}},
    {id:'land',type:'fill',source:'context',filter:['==','kind','land'],paint:{'fill-color':'#F4F0E5','fill-outline-color':'#E1DFD1'}},
    {id:'rivers',type:'line',source:'context',filter:['==','kind','river'],paint:{'line-color':'#A9C6BD','line-width':1.7}},
    {id:'roads',type:'line',source:'context',filter:['==','kind','road'],paint:{'line-color':'#FFFFFF','line-width':2.2,'line-opacity':['interpolate',['linear'],['zoom'],5,0,8,1]}},
  ]
} satisfies StyleSpecification;
export const baseStyle=process.env.EXPO_PUBLIC_MAP_STYLE_URL || offlineStyle;
export const mapPadding=(compact:boolean)=>compact?{top:12,right:16,bottom:26,left:16}:{top:62,right:22,bottom:42,left:22};
export function cameraBounds(scope:Scope):Bounds {
  if(scope.kind==='area') return scope.bounds;
  if(scope.kind==='near') return radialBounds(scope.center,scope.radius);
  return provinceBounds(scope.kind==='region'?scope.code:null);
}
export function scopeName(scope:Scope) {
  switch(scope.kind) {
    case 'region':return regions.find(r=>r.code===scope.code)?.name ?? 'Област';
    case 'near':return scope.name+' · '+scope.radius+' км';
    case 'area':return 'Избрана зона';
    default:return 'Цяла България';
  }
}

export type Pin = {
  id:string; point:Point; label:string; caption?:string; count?:number;
  selected?:boolean; center?:boolean; cluster?:boolean; press?:()=>void;
};
export function buildPins(p:MapPanelProps,zoom:number,overviewZoom:number):Pin[] {
  const scale=512*2**zoom/360;
  if(p.scope.kind==='country' && zoom<overviewZoom+1.3) {
    return regions.map(r=>{
      const count=p.counts[r.code]??0;
      const name=r.name.replace('Велико Търново','В. Търново').replace('София-град','София');
      return {id:r.code,point:anchors[r.code],count,label:r.name+', '+sellerCount(count),
        caption:scale>=145 || (scale>=96 && ['BG-01','BG-02','BG-03','BG-04','BG-05','BG-08','BG-15','BG-16','BG-18','BG-21','BG-22','BG-24'].includes(r.code))?name:undefined,
        press:()=>p.onSelectRegion(r.code)};
    });
  }
  const pins:Pin[]=groupSellers(p.farmers,zoom).map(({center,members})=>{
    const f=members[0], multi=members.length>1, together=multi&&samePlace(members);
    return { id:'seller-'+f.id, point:center, caption:multi&&!together?undefined:f.location,
      count:multi?members.length:undefined,selected:members.some(m=>m.id===p.selectedId),
      label:multi?sellerCount(members.length)+(together?', '+f.location:''):f.name+', '+f.location,
      cluster:multi&&!together,press:together?()=>p.onSearch(placeBounds(f.coordinates)):()=>p.onSelectFarmer(f.id) };
  });
  if(p.scope.kind==='near')pins.unshift({id:'center',label:p.scope.name,point:p.scope.center,center:true});
  return pins;
}
export function PinFace({pin,zoom}:{pin:Pin;zoom:number}) {
  const size=pin.id.startsWith('BG-')?Math.max(20,Math.min(34,512*2**zoom/360*0.36)):36;
  if(pin.center)return <View style={s.origin}/>;
  return <View style={{alignItems:'center'}}>
    <View style={[s.dot,{width:size,height:size},pin.selected&&{backgroundColor:color.orange}]}>
      {pin.count===undefined?<Sprout size={20} color={pin.selected?color.ink:'white'}/>:
        <Text style={{fontFamily:font.title,fontSize:Math.max(12,Math.min(16,size*0.55)),color:pin.selected?color.ink:'white'}}>{pin.count}</Text>}
    </View>
    {pin.caption&&<View pointerEvents="none" style={[s.caption,{top:size+1}]}>
      <Text numberOfLines={1} style={s.captionText}>{pin.caption}</Text>
    </View>}
  </View>;
}

type ControlsProps= {p:MapPanelProps; moved:boolean; zoomBy:(amount:number)=>void; search:()=>void};
export function MapControls({p,moved,zoomBy,search}:ControlsProps) {
  const back=p.scope.kind!=='country'||moved;
  return <>
    {!p.compact&&<>
    <View style={s.top} pointerEvents="box-none">
      <View style={[s.buttons,{flexShrink:1,marginRight:"auto"}]}>
        {back&&<Pressable style={s.control} accessibilityRole="button" accessibilityLabel="Цяла България" onPress={p.onReset}><ArrowLeft color={color.green} size={22}/></Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel="Избор на област" style={s.place} onPress={p.onPlaces}>
          <Text numberOfLines={1} style={s.label}>{scopeName(p.scope)}</Text>
          <ChevronDown size={16} color={color.green}/>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Близо до мен" style={[s.buttons,s.control]} onPress={p.onNearby}>
        {p.scope.kind==='near'?<LocateFixed color={color.green}/>:<Crosshair color={color.green}/>}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Свий картата" onPress={p.onCollapse}
        style={[s.buttons,s.control,{backgroundColor:color.green}]}>
        <X color={color.white} size={22}/>
      </Pressable>
    </View>
    <View style={[s.buttons,s.zoom]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Приближи" style={s.control} onPress={()=>zoomBy(1)}><Plus color={color.ink}/></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Отдалечи" style={[s.control,s.divider]} onPress={()=>zoomBy(-1)}><Minus color={color.ink}/></Pressable>
    </View>
    </>}
    {moved&&<Pressable style={s.area} accessibilityRole="button" onPress={search}><Search size={17} color="white"/><Text style={s.areaLabel}>Търси в тази зона</Text></Pressable>}
    <Text pointerEvents="none" style={s.credit}>geoBoundaries / Wikimedia · Natural Earth</Text>
  </>;
}
const s=StyleSheet.create({
  top:{position:'absolute',top:10,left:12,right:12,flexDirection:'row',justifyContent:'space-between',gap:6},
  buttons:{backgroundColor:color.cream,borderWidth:1,borderColor:'#CCD5C8',borderRadius:12,flexDirection:'row',maxWidth:'82%',boxShadow:'0px 1px 5px rgba(32,40,32,0.16)'},
  place:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:12,minHeight:48,flexShrink:1},
  label:{fontSize:16,fontFamily:font.bold,color:color.green,flexShrink:1},
  zoom:{position:'absolute',bottom:20,right:12,flexDirection:'column'},
  divider:{borderTopColor:color.border,borderTopWidth:1},
  control:{height:48,width:48,alignItems:'center',justifyContent:'center'},
  area:{alignSelf:'center',position:'absolute',bottom:20,backgroundColor:color.green,paddingHorizontal:14,minHeight:48,flexDirection:'row',gap:8,alignItems:'center',borderRadius:8},
  areaLabel:{color:'white',fontFamily:font.bold,fontSize:14},
  credit:{position:'absolute',bottom:2,left:6,fontSize:11,color:color.muted,backgroundColor:color.cream},
  dot:{justifyContent:'center',alignItems:'center',backgroundColor:color.green,borderColor:color.cream,borderWidth:2,borderRadius:24,boxShadow:'0px 1px 3px rgba(32,40,32,0.16)'},
  origin:{width:46,height:46,borderRadius:24,borderColor:'#417DB2',borderWidth:3,backgroundColor:'#D6E8F7'},
  caption:{position:'absolute',alignItems:'center',width:116},
  captionText:{fontSize:14,color:color.ink,fontFamily:font.bold,textShadowColor:'#FFFFFF',textShadowRadius:3,textShadowOffset:{width:0,height:0}},
});
