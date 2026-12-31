import { Pressable } from './touch';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ChevronDown, Crosshair, LocateFixed, Minus, Plus, Search, X } from './icons';
import type { FeatureCollection } from 'geojson';
import type { StyleSpecification } from 'maplibre-gl';
import { provinceBounds, regions } from '../data/regions';
import context from '../data/balkan-context.json';
import { color, font } from '../theme';
import { landscapeStyle } from '../lib/map-style';
import { groupSellers, placeBounds, radialBounds, samePlace, sellerCount, type Bounds, type Point, type Scope } from '../lib/discovery';
import type { MapPanelProps } from './map-panel.types';

// Natural Earth 1:50m countries and rivers, 1:10m roads. Local data, no tile requests.
export const offlineStyle = {
  version:8,
  sources:{context:{type:'geojson',data:context as FeatureCollection}},
  layers:[
    {id:'water', type:'background', paint:{'background-color':'#91CAD8'}},
    {id:'land',type:'fill',source:'context',filter:['==','kind','land'],paint:{'fill-color':'#D7E8C8','fill-antialias':false}},
    {id:'rivers',type:'line',source:'context',filter:['==','kind','river'],paint:{'line-color':'#73B6CE','line-width':1.7}},
    {id:'roads',type:'line',source:'context',filter:['==','kind','road'],paint:{'line-color':'#FFFFFF','line-width':2.2,'line-opacity':['interpolate',['linear'],['zoom'],5,0,8,1]}},
  ]
} satisfies StyleSpecification;
export const baseStyle=process.env.EXPO_PUBLIC_MAP_STYLE_URL || landscapeStyle;
export const mapPadding=(compact:boolean)=>compact?{top:66,right:22,bottom:32,left:22}:{top:62,right:22,bottom:42,left:22};
export function cameraBounds(scope:Scope):Bounds {
  if(scope.kind==='area') return scope.bounds;
  if(scope.kind==='near') return radialBounds(scope.center,scope.radius);
  return provinceBounds(scope.kind==='region'?scope.code:null);
}
export function scopeName(scope:Scope) {
  switch(scope.kind) {
    case 'region':return regions.find(r=>r.code===scope.code)?.name ?? 'Област';
    case 'near':return scope.name+' · '+scope.radius+' км';
    case 'area':return scope.name??'Видимата зона на картата';
    default:return 'Цяла България';
  }
}

export type Pin = {
  id:string; point:Point; label:string; caption?:string; count?:number;
  selected?:boolean; center?:boolean; cluster?:boolean; press?:()=>void;
};
export function buildPins(p:MapPanelProps,zoom:number,_overviewZoom:number,offline=false):Pin[] {
  // Both map sizes are interactive; keep all marker touch targets separated.
  const pins:Pin[]=groupSellers(p.farmers,zoom).map(({center,members})=>{
    const f=members[0], multi=members.length>1, together=multi&&samePlace(members);
    return { id:'seller-'+f.id, point:center, caption:offline&&(!multi||together)?f.location:undefined,
      count:multi?members.length:undefined,selected:members.some(m=>m.id===p.selectedId),
      label:multi?sellerCount(members.length)+(together?', '+f.location:''):f.name+', '+f.location,
      cluster:multi&&!together,press:together?()=>p.onSearch(placeBounds(f.coordinates)):()=>p.onSelectFarmer(f.id) };
  });
  if(p.scope.kind==='near')pins.unshift({id:'center',label:p.scope.name,point:p.scope.center,center:true});
  return pins;
}
export function PinFace({pin}:{pin:Pin;zoom:number}) {
  const size=pin.count===undefined?18:pin.id.startsWith('BG-')?22:28;
  if(pin.center)return <View style={s.origin}/>;
  return <View style={{alignItems:'center'}}>
    <View style={[s.dot,{width:size,height:size},pin.selected&&{backgroundColor:color.orange}]}>
      {pin.count!==undefined&&<Text style={{fontFamily:font.title,fontSize:13,color:'white'}}>{pin.count}</Text>}
    </View>
    {pin.caption&&<View pointerEvents="none" style={[s.caption,{top:size+3}]}>
      <Text numberOfLines={1} style={s.captionText}>{pin.caption}</Text>
    </View>}
  </View>;
}

type ControlsProps= {p:MapPanelProps; offline?:boolean; moved:boolean; zoomBy:(amount:number)=>void; search:()=>void};
export function MapControls({p,moved,zoomBy,search,offline=false}:ControlsProps) {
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
    </>}
    <View style={[s.buttons,p.compact?s.compactZoom:s.zoom]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Приближи" style={s.control} onPress={()=>zoomBy(1)}><Plus color={color.ink}/></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Отдалечи" style={[s.control,p.compact?s.compactDivider:s.divider]} onPress={()=>zoomBy(-1)}><Minus color={color.ink}/></Pressable>
    </View>
    {p.compact&&<View pointerEvents="none" style={[s.scopeTag,{bottom:moved?92:30}]}>
      <Text style={s.scopeText}>Резултати · {scopeName(p.scope)}</Text>
      {moved&&<Text style={s.scopeHint}>Търсенето ще обхване видимата карта.</Text>}
    </View>}
    {moved&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,{borderWidth:2,borderColor:color.green}]}/>}
    {moved&&<Pressable accessibilityHint="Търси във видимата част на картата" style={s.area} accessibilityRole="button" onPress={search}><Search size={17} color="white"/><Text style={s.areaLabel}>Търси в тази зона</Text></Pressable>}
    {offline&&<View pointerEvents="none" style={s.credit}>
      <Text accessibilityLiveRegion="polite" style={s.creditText}>Опростена карта</Text>
      <Text style={s.creditText}> · geoBoundaries · Natural Earth</Text>
    </View>}
  </>;
}
const s=StyleSheet.create({
  scopeTag:{position:'absolute',left:12,right:12,alignSelf:'flex-start',backgroundColor:color.cream,paddingHorizontal:10,paddingVertical:6,borderRadius:6},
  scopeText:{fontFamily:font.bold,fontSize:13,color:color.green},
  scopeHint:{fontFamily:font.regular,fontSize:12,color:color.muted,marginTop:3},
  top:{position:'absolute',top:10,left:12,right:12,flexDirection:'row',justifyContent:'space-between',gap:6},
  buttons:{backgroundColor:color.cream,borderWidth:1,borderColor:'#CCD5C8',borderRadius:12,flexDirection:'row',maxWidth:'82%',boxShadow:'0px 1px 5px rgba(32,40,32,0.16)'},
  place:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:12,minHeight:48,flexShrink:1},
  label:{fontSize:16,fontFamily:font.bold,color:color.green,flexShrink:1},
  zoom:{position:'absolute',bottom:20,right:12,flexDirection:'column'},
  compactZoom:{position:'absolute',top:10,left:12,flexDirection:'row'},
  compactDivider:{borderLeftColor:color.border,borderLeftWidth:1},
  divider:{borderTopColor:color.border,borderTopWidth:1},
  control:{height:48,width:48,alignItems:'center',justifyContent:'center'},
  area:{alignSelf:'center',position:'absolute',bottom:32,backgroundColor:color.green,paddingHorizontal:14,minHeight:48,flexDirection:'row',gap:8,alignItems:'center',borderRadius:8},
  areaLabel:{color:'white',fontFamily:font.bold,fontSize:14},
  credit:{position:'absolute',bottom:2,left:6,right:6,flexDirection:'row',flexWrap:'wrap',backgroundColor:color.cream},
  creditText:{fontSize:11,color:color.muted},
  dot:{justifyContent:'center',alignItems:'center',backgroundColor:'#287D34',borderColor:'#FFFEF5',borderWidth:2.5,borderRadius:24,boxShadow:'0px 1px 2px rgba(32,55,25,0.12)'},
  origin:{width:12,height:12,borderRadius:6,borderColor:'#417DB2',borderWidth:2,backgroundColor:'#D6E8F7'},
  caption:{position:'absolute',alignItems:'center',width:116},
  captionText:{fontSize:14,color:color.ink,fontFamily:font.bold,textShadowColor:'#FFFFFF',textShadowRadius:3,textShadowOffset:{width:0,height:0}},
});
