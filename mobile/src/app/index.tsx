import { useEffect, useMemo, useState } from 'react';
import { BackHandler, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Carrot, ChevronRight, Egg, Heart, LayoutGrid, Map as MapIcon, MapPin, Milk, Plus, Search, ShoppingBag, UserRound, Wheat, X, Flower2 } from '../components/icons';
import MapPanel from '../components/map-panel';
import { scopeName } from '../components/map-shared';
import { ResultsSheet, collapsed } from '../components/results-sheet';
import { Places } from '../components/places';
import { categories, farmers, type Category, type Farmer } from '../data/farmers';
import { regions } from '../data/regions';
import { filterFarmers } from '../lib/search';
import { countsByRegion, distance, inScope, type Scope } from '../lib/discovery';
import {color as c,font} from '../theme';

const modes={all:'Всички',retail:'На дребно',wholesale:'На едро'};
const tabs=['Карта','Продукти','Добави','Поръчки','Профил'] as const;
const icons=[MapIcon,LayoutGrid,Plus,ShoppingBag,UserRound];
const categoryIcons=[LayoutGrid,Carrot,Milk,Flower2,Egg];
const regionNames=Object.fromEntries(regions.map(r=>[r.code,r.name]));

export default function HomeScreen(){
  const {width,height}=useWindowDimensions();
  const wide=width>=980;
  const {page}=useLocalSearchParams<{page?:string}>();
  const tab=tabs.find(t=>t===page)??tabs[0];
  const navigate=(page:typeof tabs[number])=>router.setParams({page});
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState<Category>('Всички');
  const [mode,setMode]=useState<keyof typeof modes>('retail');
  const [scope,setScope]=useState<Scope>({kind:'country'});
  const [places,setPlaces]=useState<'nearby'|'regions'|null>(null);
  const [preview,setPreview]=useState<string>();
  const [profile,setProfile]=useState<Farmer>();
  const [saved,setSaved]=useState<string[]>([]);
  const [step,setStep]=useState(0);
  const [space,setSpace]=useState(0);
  const matches=useMemo(
    ()=>filterFarmers(farmers,query,category,null,mode,regionNames),
    [query,category,mode],
  );
  const counts=useMemo(()=>countsByRegion(matches),[matches]);
  const results=useMemo(()=>inScope(matches,scope),[matches,scope]);
  const active=results.find(f=>f.id===preview);
  const rows=active?[active,...results.filter(f=>f!==active)]:results;
  function choose(next:Scope){
    setScope(next);setPlaces(null);setPreview(undefined);setStep(0);
  }
  function clear(){
    setMode('retail');setCategory('Всички');setQuery('');choose({kind:'country'});
  }
  function save(id:string){
    setSaved(ids=>ids.includes(id)?ids.filter(i=>i!==id):[...ids,id]);
  }
  useEffect(()=>{
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(tab!=='Карта'){router.setParams({page:'Карта'});return true}
      if(step>0||preview){setStep(0);setPreview(undefined);return true}
      if(scope.kind!=='country'){choose({kind:'country'});return true}
      return false;
    });
    return ()=>listener.remove();
  },[scope,step,preview,tab]);

  const search=<View style={[s.search,wide&&{maxWidth:590,flex:1}]}>
    <Search color={c.muted} size={21}/>
    <TextInput value={query} onChangeText={v=>{setQuery(v);setPreview(undefined)}} style={s.input}
      placeholder="Продукт, производител или място" placeholderTextColor={c.muted}
      accessibilityLabel="Търсене" returnKeyType="search"/>
    {!!query&&<Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Изчисти търсенето" onPress={()=>setQuery('')}><X color={c.green} size={19}/></Pressable>}
  </View>;
  const filters=<View style={[s.filters,wide&&s.horizontal]}>
    <View style={[s.modes,wide&&{width:326}]}>
      {(Object.keys(modes) as (keyof typeof modes)[]).map(key=>
        <Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:mode===key}}
          onPress={()=>{setMode(key);setPreview(undefined)}} style={[s.mode,key===mode&&s.on]}>
          <Text style={[s.modeText,key===mode&&s.green]}>{modes[key]}</Text>
        </Pressable>)}
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categories} keyboardShouldPersistTaps="handled">
      {categories.map((name,i)=>{
        const Icon=categoryIcons[i],on=category===name;
        return <Pressable key={name} accessibilityRole="button" accessibilityState={{selected:on}} style={s.category}
          onPress={()=>{setCategory(on?'Всички':name);setPreview(undefined)}}>
          <View style={[s.chip,on&&s.selected]}><Icon size={17} strokeWidth={1.8} color={on?c.green:c.ink}/>
            <Text style={[s.small,on&&s.green]}>{name}</Text></View>
        </Pressable>
      })}
    </ScrollView>
  </View>;
  const browse=tab==='Карта'||tab==='Продукти';
  function heart(f:Farmer){
    const checked=saved.includes(f.id);
    return <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel={checked?'Премахни от любими':'Добави в любими'} onPress={()=>save(f.id)}>
      <Heart size={21} color={checked?c.green:c.muted} fill={checked?c.green:'transparent'}/>
    </Pressable>;
  }
  const list=<FlatList key={tab+'-'+(active?.id??'')} data={tab==='Профил'?farmers.filter(f=>saved.includes(f.id)):rows}
    style={{flex:1}} keyExtractor={f=>f.id} keyboardShouldPersistTaps="handled"
    ListEmptyComponent={<View style={s.empty}>
      {tab==='Профил'?<Text style={s.body}>Натисни сърцето до производител, за да го запазиш тук.</Text>:<>
      <Text style={s.name}>Няма намерени производители</Text>
      <Text style={s.body}>{scope.kind==='near'?'Увеличи радиуса или избери друго място.':'Промени филтрите или провери в съседна област.'}</Text>
      <Pressable style={s.action} onPress={()=>setPlaces(scope.kind==='near'?'nearby':'regions')}><Text style={s.link}>Промени района</Text></Pressable>
      <Pressable style={s.action} onPress={clear}><Text style={s.link}>Изчисти филтрите</Text></Pressable>
      </>}
    </View>}
    renderItem={({item:f})=>{
      const selected=tab==='Карта'&&f.id===active?.id;
      return <View style={[s.seller,selected&&s.highlight]}>
        <Pressable style={s.copy} accessibilityRole="button" onPress={()=>setProfile(f)}>
          <Text style={s.name}>{tab==='Продукти'?f.products.join(' · '):f.name}</Text>
          <View style={s.location}><MapPin size={14} color={c.muted}/>
            <Text style={s.muted}>{f.location}{scope.kind==='near'?' · '+distance(scope.center,f.coordinates).toLocaleString('bg',{maximumFractionDigits:1})+' км':''}</Text>
          </View>
          <Text style={s.products}>{tab==='Продукти'?f.name:f.products.join(' · ')}</Text>
          {selected&&<>
            <Text style={s.green}>В наличност</Text>
            <View style={s.location}><Text style={s.link}>Виж обявите</Text><ChevronRight size={17} color={c.green}/></View>
          </>}
        </Pressable>
        {heart(f)}
      </View>
    }}/>;
  return <SafeAreaView style={s.safe}>
    <View style={s.header}>
      <Pressable style={s.brand} onPress={()=>{navigate('Карта');clear()}}>
        <Wheat color={c.green} size={28} strokeWidth={2}/>
        <Text style={s.brandText}>Местен пазар</Text>
      </Pressable>
      {wide&&browse&&search}
      <Pressable style={s.favorite} accessibilityRole="button" accessibilityLabel="Любими" onPress={()=>navigate('Профил')}>
        <Heart size={22} color={c.green}/>{(wide||!!saved.length)&&<Text style={s.link}>{wide?'Любими ':''}{saved.length||''}</Text>}
      </Pressable>
    </View>
    {!wide&&browse&&<View style={{paddingHorizontal:16}}>{search}</View>}
    {browse&&filters}
    {tab==='Карта'?<View style={s.workspace} onLayout={e=>setSpace(e.nativeEvent.layout.height)}>
      <View style={{flex:1,marginBottom:wide?0:collapsed}}>
        <MapPanel scope={scope} farmers={results} counts={counts} selectedId={active?.id}
          onSelectRegion={code=>choose({kind:'region',code})}
          onSelectFarmer={id=>{setPreview(id);setStep(1)}}
          onNearby={()=>setPlaces('nearby')} onPlaces={()=>setPlaces('regions')}
          onSearch={bounds=>choose({kind:'area',bounds})} onReset={()=>choose({kind:'country'})}/>
      </View>
      <ResultsSheet count={results.length} step={step} setStep={setStep} height={space} wide={wide}
        title={scopeName(scope)}>{list}</ResultsSheet>
    </View>:<View style={s.page}>
      <Text style={s.heading}>{tab==='Профил'?'Любими производители':tab}</Text>
      {tab==='Продукти'&&<Pressable style={s.action} onPress={()=>setPlaces('regions')}><Text style={s.link}>{scopeName(scope)} · Промени района</Text></Pressable>}
      {tab==='Профил'||tab==='Продукти'?list:<Text style={s.body}>{tab==='Добави'?'Публикуването на обяви':'Управлението на поръчки'} ще бъде достъпно в следваща версия.</Text>}
    </View>}
    <View style={s.nav}>
      {tabs.map((t,i)=>{
        const Icon=icons[i],on=t===tab;
        return <Pressable key={t} accessibilityRole="tab" accessibilityState={{selected:on}}
          onPress={()=>navigate(t)} style={s.navItem}>
          <View style={i===2?s.add:s.navIcon}><Icon size={i===2?27:23} strokeWidth={on?2.3:1.8} color={on&&i!==2?c.green:c.ink}/></View>
          <Text style={[s.navText,on&&s.green]}>{t}</Text>
        </Pressable>
      })}
    </View>
    {places&&<Places nearby={places==='nearby'} scope={scope} counts={counts} close={()=>setPlaces(null)} choose={choose}/>}
    {!!profile&&<Modal transparent animationType="fade" onRequestClose={()=>setProfile(undefined)}>
      <SafeAreaView style={s.overlay}>
        <View style={[s.dialog,{maxHeight:height*0.85}]}>
          <View style={s.header}>
            <Text style={s.muted}>Примерен профил</Text>
            <Pressable accessibilityLabel="Затвори" accessibilityRole="button" style={s.icon} onPress={()=>setProfile(undefined)}><X color={c.ink}/></Pressable>
          </View>
          <ScrollView contentContainerStyle={s.empty}>
            <View style={s.location}><Text style={[s.heading,{flex:1}]}>{profile.name}</Text>{heart(profile)}</View>
            <Text style={s.body}>{profile.location} · {profile.sales==='wholesale'?'На едро':profile.sales==='both'?'На дребно и на едро':'На дребно'}</Text>
            <Text style={s.body}>{profile.description}</Text>
            <Text style={s.name}>Обяви</Text>
            {profile.products.map(product=><View key={product} style={s.productRow}><Text style={s.body}>{product}</Text><Text style={s.green}>В наличност</Text></View>)}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>}
  </SafeAreaView>;
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:c.cream},
  workspace:{flex:1,flexDirection:'row-reverse',overflow:'hidden'},
  header:{paddingHorizontal:16,minHeight:56,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:16,paddingVertical:4},
  brand:{flexDirection:'row',alignItems:'center',gap:8,minHeight:48},
  brandText:{fontFamily:font.title,color:c.green,fontSize:23,letterSpacing:-0.8},
  favorite:{flexDirection:'row',minHeight:48,minWidth:48,alignItems:'center',justifyContent:'center',gap:7},
  search:{backgroundColor:'white',borderWidth:1,borderColor:c.border,borderRadius:10,minHeight:48,flexDirection:'row',alignItems:'center',gap:9,paddingLeft:14},
  input:{flex:1,fontSize:16,fontFamily:font.regular,color:c.ink,minHeight:46,paddingRight:6},
  icon:{width:48,height:48,justifyContent:'center',alignItems:'center'},
  filters:{borderBottomWidth:1,borderColor:c.border,paddingVertical:2},
  horizontal:{flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:12},
  modes:{flexDirection:'row',alignItems:'center'},
  mode:{flex:1,minHeight:48,alignItems:'center',justifyContent:'center',borderBottomWidth:3,borderColor:'transparent'},
  modeText:{fontSize:15,fontFamily:font.medium,color:c.muted},
  on:{borderColor:c.green},
  categories:{gap:8,paddingHorizontal:14},
  category:{minHeight:48,justifyContent:'center'},
  chip:{flexDirection:'row',gap:6,alignItems:'center',paddingHorizontal:11,minHeight:36,borderColor:c.border,borderWidth:1,borderRadius:8},
  selected:{backgroundColor:c.sage,borderColor:'#9FB69A'},
  small:{fontFamily:font.medium,color:c.ink,fontSize:13},
  seller:{flexDirection:'row',paddingLeft:18,paddingRight:5,paddingVertical:6,borderBottomWidth:1,borderColor:c.border},
  highlight:{backgroundColor:'white',borderLeftColor:c.orange,borderLeftWidth:4},
  copy:{flex:1,paddingVertical:9,gap:6},
  name:{fontFamily:font.bold,fontSize:16,color:c.ink},
  location:{flexDirection:'row',gap:4,alignItems:'center'},
  muted:{fontSize:14,fontFamily:font.regular,color:c.muted},
  products:{color:c.green,fontFamily:font.medium,fontSize:14,lineHeight:20},
  green:{color:c.green,fontFamily:font.bold},
  link:{fontSize:15,color:c.green,fontFamily:font.bold},
  body:{fontSize:16,lineHeight:23,color:c.ink,fontFamily:font.regular},
  empty:{padding:18,gap:12},
  action:{minHeight:48,justifyContent:'center'},
  page:{flex:1,width:'100%',maxWidth:760,alignSelf:'center',padding:16,gap:8},
  heading:{fontSize:24,fontFamily:font.title,color:c.ink},
  nav:{borderTopWidth:1,borderColor:c.border,justifyContent:'center',flexDirection:'row',paddingVertical:5},
  navItem:{flex:1,maxWidth:176,alignItems:'center',justifyContent:'flex-end',gap:3,minHeight:58},
  navText:{fontSize:12,color:c.ink,fontFamily:font.medium},
  navIcon:{height:34,justifyContent:'center'},
  add:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:c.orange},
  overlay:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(30,40,30,0.38)',padding:12},
  dialog:{width:'100%',maxWidth:480,borderRadius:16,backgroundColor:c.cream},
  productRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',minHeight:48,borderTopWidth:1,borderColor:c.border},
});
