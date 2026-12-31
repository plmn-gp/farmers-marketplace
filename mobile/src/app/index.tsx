import { Pressable } from '../components/touch';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, FlatList, Image, Modal, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, Carrot, Egg, Heart, LayoutGrid, Map as MapIcon, MapPin, Milk, Plus, Search, ShoppingBag, UserRound, Wheat, X, Flower2 } from '../components/icons';
import MapView from '../components/map-panel';
import { scopeName } from '../components/map-shared';
import { ResultsSheet, collapsed } from '../components/results-sheet';
import { Places } from '../components/places';
import { categories, type Category, type Farmer } from '../data/farmers';
import { regions, provinces } from '../data/regions';
import { provinceAt } from '../lib/interaction';
import { Catalogue, ProductDetails, listingImage } from '../components/catalogue';
import { sorted, price, type Listing, type Sort } from '../lib/catalogue';
import { useMarket } from '../lib/use-market';
import { AccountPanel } from '../components/account';
import { SellerTab } from '../components/seller';
import { RequestsTab } from '../components/requests';
import { TeamPanel } from '../components/team';
import { filterFarmers } from '../lib/search';
import { countsByRegion, distance, inScope, type Scope } from '../lib/discovery';
import {color as c,font} from '../theme';

import type { MapCamera, MapPanelProps } from '../components/map-panel.types';

const MapPanel=memo(MapView);
const modes={all:'Всички',retail:'На дребно',wholesale:'На едро'};
const tabs=['Разгледай','Любими','Добави','Заявки','Профил'] as const;
const icons=[MapIcon,Heart,Plus,ShoppingBag,UserRound];
const categoryIcons=[LayoutGrid,Carrot,Milk,Flower2,Egg];
const regionNames=Object.fromEntries(regions.map(r=>[r.code,r.name]));

export default function HomeScreen(){
  const {width,height,fontScale}=useWindowDimensions();
  const wide=width>=980;
  const {page,view}=useLocalSearchParams<{page?:string;view?:string}>();
  const tab=tabs.find(t=>t===page)??tabs[0];
  const productsView=view==='products'||page==='Продукти';
  const [favoriteProducts,setFavoriteProducts]=useState(false);
  const offsets=useRef<Record<string,number>>({});
  const farmList=useRef<FlatList<Farmer>>(null);
  const restoredList=useRef('');
  const attachFarmList=useCallback((node:FlatList<Farmer>|null)=>{farmList.current=node;if(!node)restoredList.current=''},[]);
  const [expanded,setExpanded]=useState(false);
  const [mapTouching,setMapTouching]=useState(false);
  const [filterOpen,setFilterOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState<Category>('Всички');
  const [mode,setMode]=useState<keyof typeof modes>('retail');
  const [scope,setScope]=useState<Scope>({kind:'country'});
  const lastCamera=useRef<{scope:Scope;camera:MapCamera}|null>(null);
  const readCamera=useCallback(()=>lastCamera.current?.scope===scope?lastCamera.current.camera:undefined,[scope]);
  const rememberCamera=useCallback((camera:MapCamera)=>{lastCamera.current={scope,camera}},[scope]);
  const [places,setPlaces]=useState<'nearby'|'regions'|null>(null);
  const [preview,setPreview]=useState<string>();
  const [profile,setProfile]=useState<Farmer>();
  const [saved,setSaved]=useState<string[]>([]);
  const [step,setStep]=useState(0);
  const [space,setSpace]=useState(0);
  const searchTerm=useDeferredValue(query);
  const [product,setProduct]=useState<Listing>();
  const [liked,setLiked]=useState<Listing[]>([]);
  const [sort,setSort]=useState<Sort>('default');
  const [available,setAvailable]=useState(false);
  const [delivery,setDelivery]=useState(false);
  const {market,source,retry}=useMarket();
  const examples=source==='fixtures';
  const offers=useMemo(()=>market.offersFor(mode).filter(p=>
    (!available||p.available)&&(!delivery||p.delivery)&&
    filterFarmers([{...p.seller,products:[p.name],categories:[p.category]}],searchTerm,category,null,mode,regionNames).length>0
  ),[market,available,delivery,mode,searchTerm,category]);
  const matches=useMemo(()=>Array.from(new Set(offers.map(p=>p.seller))),[offers]);
  const counts=useMemo(()=>countsByRegion(matches),[matches]);
  const results=useMemo(()=>inScope(matches,scope),[matches,scope]);
  const items=useMemo(()=>results.flatMap(f=>offers.filter(p=>p.seller===f)),[results,offers]);
  const effectiveSort=sort==='nearest'&&scope.kind!=='near'?'default':sort;
  const actions={saved:liked.map(p=>p.id),toggle:(id:string)=>{
    const target=(product?.id===id?product:undefined)??items.find(p=>p.id===id)??liked.find(p=>p.id===id);
    setLiked(prev=>prev.some(p=>p.id===id)?prev.filter(p=>p.id!==id):target?[...prev,target]:prev);
  }};
  const active=results.find(f=>f.id===preview);
  const rows=active?[active,...results.filter(f=>f!==active)]:results;
  const choose=useCallback((next:Scope)=>{
    if(next.kind==="near")setSort("nearest");
    setScope(next);setPlaces(null);setPreview(undefined);setStep(0);
  },[setScope,setPreview,setPlaces,setStep,setSort]);
  const mapActions=useMemo<Omit<MapPanelProps,'compact'|'scope'|'farmers'|'counts'|'selectedId'>>(()=>({
    onSelectRegion:code=>choose({kind:'region',code}),
    onSelectFarmer:id=>{setPreview(id);setStep(1)},
    onCollapse:()=>{setExpanded(false);setStep(0)},
    onNearby:()=>setPlaces('nearby'),
    onPlaces:()=>setPlaces('regions'),
    onSearch:bounds=>{const code=provinceAt([(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2],provinces);choose({kind:'area',bounds,name:code?'Зона около '+regionNames[code]:'Избрана зона на картата'})},
    onReset:()=>choose({kind:'country'}),
  }),[choose,setPreview,setStep,setExpanded,setPlaces]);
  function navigate(page:typeof tabs[number]){
    if(page==='Любими'&&!saved.length&&liked.length)setFavoriteProducts(true);
    router.setParams({page});
  }
  function clear(){
    setSort("default");setAvailable(false);setDelivery(false);setMode('retail');setCategory('Всички');setQuery('');choose({kind:'country'});
  }
  function save(id:string){
    setSaved(ids=>ids.includes(id)?ids.filter(i=>i!==id):[...ids,id]);
  }
  useEffect(()=>{
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(tab!=='Разгледай'){router.setParams({page:'Разгледай'});return true}
      if(step>0||preview){setStep(0);setPreview(undefined);return true}
      if(expanded){setExpanded(false);return true}
      if(scope.kind!=='country'){choose({kind:'country'});return true}
      return false;
    });
    return ()=>listener.remove();
  },[scope,step,preview,tab,choose,expanded]);

  const search=<View style={[s.search,wide&&{maxWidth:590,flex:1}]}>
    <Search color={c.muted} size={21}/>
    <TextInput value={query} onChangeText={v=>{setQuery(v);setPreview(undefined)}} style={s.input}
      placeholder="Търси продукт или ферма" placeholderTextColor={c.muted}
      accessibilityLabel="Търсене" returnKeyType="search"/>
    {!!query&&<Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Изчисти търсенето" onPress={()=>{setPreview(undefined);setQuery('')}}><X color={c.green} size={19}/></Pressable>}
  </View>;
  const filtered=available||delivery||category!=='Всички'||mode!=='retail';
  const filters=<Modal transparent animationType="fade" visible={filterOpen} onRequestClose={()=>setFilterOpen(false)}>
    <SafeAreaView style={s.overlay}>
      <View style={[s.dialog,{maxHeight:'92%'}]}>
        <View style={s.header}>
          <Text style={s.heading}>Филтри</Text>
          <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Затвори" onPress={()=>setFilterOpen(false)}><X color={c.ink}/></Pressable>
        </View>
        <ScrollView contentContainerStyle={{paddingHorizontal:16,gap:4}}>
          <Text style={s.name}>Вид продажба</Text>
          {(Object.keys(modes) as (keyof typeof modes)[]).map(key=>
            <Pressable key={key} accessibilityRole="radio" accessibilityState={{checked:mode===key}}
              onPress={()=>{setMode(key);setPreview(undefined)}} style={[s.option,mode===key&&s.selected]}>
              <Text style={s.body}>{modes[key]}</Text>{mode===key&&<Text style={s.link}>✓</Text>}
            </Pressable>)}
          <Text style={[s.name,{marginTop:14}]}>Категория</Text>
          {categories.map((name,i)=>{
            const Icon=categoryIcons[i],on=category===name;
            return <Pressable key={name} accessibilityRole="radio" accessibilityState={{checked:on}} style={[s.option,on&&s.selected]}
              onPress={()=>{setCategory(name);setPreview(undefined)}}>
              <Icon size={20} color={c.green}/><Text style={[s.body,{flex:1}]}>{name}</Text>{on&&<Text style={s.link}>✓</Text>}
            </Pressable>
          })}
          <Text style={[s.name,{marginTop:14}]}>Наличност и получаване</Text>
          {([{label:'Само налични',value:available,set:setAvailable},{label:'С доставка',value:delivery,set:setDelivery}]).map(o=>
            <Pressable key={o.label} accessibilityRole="checkbox" accessibilityState={{checked:o.value}}
              style={[s.option,o.value&&s.selected]} onPress={()=>{o.set(!o.value);setPreview(undefined)}}>
              <Text style={s.body}>{o.label}</Text>{o.value&&<Text style={s.link}>✓</Text>}
            </Pressable>)}
        </ScrollView>
        <Pressable style={s.apply} accessibilityRole="button" onPress={()=>setFilterOpen(false)}>
          <Text style={{fontFamily:font.bold,fontSize:17,color:'white'}}>Покажи резултатите ({productsView?items.length:results.length})</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  </Modal>;
  const browse=tab==='Разгледай';
  const favorites=tab==='Любими';
  const showProducts=favorites?favoriteProducts:productsView;
  const listKey=JSON.stringify([tab,showProducts,expanded,searchTerm,category,mode,scope,available,delivery,preview]);
  const getScrollOffset=()=>offsets.current[listKey]??0;
  const rememberOffset=(offset:number)=>{offsets.current[listKey]=offset};
  const gridItems=favorites?liked:sorted(active?items.filter(p=>p.seller.id===active.id):items,effectiveSort,searchTerm);
  function heart(f:Farmer){
    const checked=saved.includes(f.id);
    return <Pressable style={[s.icon,s.farmHeart]} accessibilityRole="button" accessibilityState={{selected:checked}} accessibilityLabel={(checked?'Премахни от любими ':'Запази ферма ')+f.name} onPress={()=>save(f.id)}>
      <Heart size={21} color={checked?c.green:c.muted} fill={checked?c.green:'transparent'}/>
    </Pressable>;
  }
  const mapHeight=Math.min(360,Math.max(230,Math.round(height*(fontScale>1.2?0.27:0.34))));
  const map=<MapPanel compact={!expanded} scope={scope} farmers={results} counts={counts}
    selectedId={active?.id} getCamera={readCamera} onCameraChange={rememberCamera} {...mapActions}/>;
  const viewSwitch=<View style={s.viewSwitch}>
    {['Ферми','Продукти'].map((name,i)=><Pressable key={name} accessibilityRole="tab"
      aria-selected={showProducts===!!i} accessibilityState={{selected:showProducts===!!i}} onPress={()=>favorites?setFavoriteProducts(!!i):router.setParams({view:i?'products':'farms'})}
      style={[s.segment,showProducts===!!i&&s.current]}><Text style={[s.viewLabel,showProducts===!!i&&s.viewLabelOn]}>{name}</Text></Pressable>)}
  </View>;
  const resultHeader=<>
    {browse&&!expanded&&<View style={[s.mapFrame,{height:mapHeight}]}
      onTouchStart={()=>setMapTouching(true)} onTouchEnd={e=>{if(!e.nativeEvent.touches.length)setMapTouching(false)}} onTouchCancel={()=>setMapTouching(false)}>
      {map}
      <Pressable accessibilityRole="button" accessibilityLabel="Разгъни картата" style={s.expand}
        onPress={()=>{setMapTouching(false);setStep(0);setExpanded(true)}}>
        <View pointerEvents="none" style={{width:20,height:20}}>
          {[{top:0,left:0,borderTopWidth:2,borderLeftWidth:2},{top:0,right:0,borderTopWidth:2,borderRightWidth:2},{bottom:0,left:0,borderBottomWidth:2,borderLeftWidth:2},{bottom:0,right:0,borderBottomWidth:2,borderRightWidth:2}].map((corner,i)=><View key={i} style={[{position:'absolute',width:7,height:7,borderColor:c.green},corner]}/>)}
        </View>
      </Pressable>
    </View>}
    {browse&&<View style={s.section}>
      <Text accessibilityRole="header" style={s.title}>{results.length} {results.length===1?'ферма':'ферми'} · {items.length} {items.length===1?'продукт':'продукта'}</Text>
      {examples&&<Text style={s.sample}>Примерни данни</Text>}
    </View>}
    {viewSwitch}
    {browse&&active&&<View style={s.selection}>
      <Text style={[s.link,{flex:1}]}>{active.name}</Text>
      <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Покажи всички ферми" onPress={()=>setPreview(undefined)}><X size={20} color={c.green}/></Pressable>
    </View>}
  </>;
  const list=<FlatList scrollEnabled={!mapTouching} testID="farm-results" ref={attachFarmList} key={listKey} ListHeaderComponent={resultHeader}
    data={favorites?market.farmers.filter(f=>saved.includes(f.id)):rows}
    style={{flex:1,minHeight:0}} keyExtractor={f=>f.id} keyboardShouldPersistTaps="handled"
    contentContainerStyle={{paddingBottom:20}} scrollEventThrottle={100}
    onScroll={e=>{if(restoredList.current===listKey)rememberOffset(e.nativeEvent.contentOffset.y)}}
    onContentSizeChange={()=>{if(restoredList.current!==listKey){const offset=getScrollOffset();if(offset)farmList.current?.scrollToOffset({offset,animated:false});restoredList.current=listKey}}}
    ListEmptyComponent={<View style={s.empty}>
      {favorites?<Text style={s.body}>Натисни сърцето до ферма, за да я запазиш тук.</Text>:<>
        <Text style={s.name}>{source==='loading'?'Зареждане…':source==='offline'?'Каталогът не е достъпен':'Няма намерени ферми'}</Text>
        {source!=='loading'&&source!=='offline'&&<>
          <Text style={s.body}>{scope.kind==='near'?'Увеличи радиуса или избери друго място.':'Промени филтрите или провери в съседна област.'}</Text>
          <Pressable accessibilityRole="button" style={s.action} onPress={()=>setPlaces(scope.kind==='near'?'nearby':'regions')}><Text style={s.link}>Промени района</Text></Pressable>
          <Pressable accessibilityRole="button" style={s.action} onPress={clear}><Text style={s.link}>Изчисти филтрите</Text></Pressable>
        </>}
      </>}
    </View>}
    renderItem={({item:f})=>{
      const farmOffers=favorites?market.offersFor(mode,[f]):offers.filter(p=>p.seller.id===f.id);
      return <View style={[s.seller,browse&&f.id===active?.id&&s.highlight]}>
        <View style={s.farmHeading}>
          <Pressable style={s.copy} accessibilityRole="button" accessibilityLabel={'Профил на '+f.name} onPress={()=>setProfile(f)}>
            <Text style={s.farmName}>{f.name}</Text>
            <View style={s.location}><MapPin size={14} color={c.muted}/>
              <Text style={[s.muted,s.farmLocation,{flex:1}]}>{f.location}{scope.kind==='near'?' · '+distance(scope.center,f.coordinates).toLocaleString('bg',{maximumFractionDigits:1})+' км':''}</Text>
            </View>
          </Pressable>
          {heart(f)}
        </View>
        <View style={[s.previews,(fontScale>1.2||width<340)&&{flexDirection:'column'}]}>
          {sorted(farmOffers,'default').slice(0,2).map(p=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name+' · '+price(p)+' · '+f.name}
            style={s.preview} onPress={()=>setProduct(p)}>
            <Image source={listingImage(p)} style={[s.thumbnail,width<380&&{width:76,height:54}]} accessibilityIgnoresInvertColors/>
            <View style={{flex:1,gap:3}}><Text style={s.previewName}>{p.name}</Text><Text style={s.previewPrice}>{p.available?price(p).replaceAll(' ','\u00a0').replace('/','/\u200b'):'Изчерпано'}</Text></View>
          </Pressable>)}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={'Всички продукти от '+f.name} style={s.farmAction} onPress={()=>setProfile(f)}>
          <Text style={[s.link,{color:c.white}]}>Всички продукти →</Text>
        </Pressable>

      </View>;
    }}/>;
  const catalogue=<Catalogue key={listKey} {...actions} examples={false} favorites={favorites} items={gridItems}
    header={resultHeader} scrollEnabled={!mapTouching} getScrollOffset={getScrollOffset} onScrollOffset={rememberOffset}
    sort={effectiveSort} scope={scope} open={setProduct} seller={setProfile} reset={clear}
    select={key=>{if(key==='nearest'&&scope.kind!=='near')setPlaces('nearby');setSort(key)}}/>;
  const content=showProducts?catalogue:list;
  return <SafeAreaView style={s.safe}>
    <View style={[s.header,s.masthead]}>
      <View style={s.brand}>
        <Wheat color={c.white} size={28} strokeWidth={2}/>
        <Text numberOfLines={1} adjustsFontSizeToFit style={s.brandText}>{favorites?'Любими':'Местен пазар'}</Text>
      </View>
      {wide&&browse&&search}

      <Pressable style={s.favorite} accessibilityRole="button" accessibilityLabel="Любими" onPress={()=>{setFavoriteProducts(showProducts||(!saved.length&&!!liked.length));navigate('Любими')}}>
        <Heart size={22} color={c.white}/>{(wide||!!(saved.length+liked.length))&&<Text style={[s.link,s.light]}>{wide?'Любими ':''}{(saved.length+liked.length)||''}</Text>}
      </Pressable>
    </View>
    {!wide&&browse&&<View style={s.searchBand}>{search}</View>}
    {browse&&(source==='loading'||source==='offline')&&<View style={s.dataNotice}>
      <Text accessibilityLiveRegion="polite" style={[s.body,{flex:1}]}>
        {source==='loading'?'Зареждане на производителите…':'Няма връзка с каталога. Опитай отново.'}
      </Text>
      {source==='offline'&&<Pressable accessibilityRole="button" style={s.action} onPress={retry}>
        <Text style={s.link}>Опитай пак</Text>
      </Pressable>}
    </View>}
    {browse&&<View style={s.tools}>
      <Pressable accessibilityRole="button" style={s.place} onPress={()=>setPlaces('regions')}>
        <MapPin size={19} color={c.green}/><Text numberOfLines={1} style={[s.link,{flexShrink:1}]}>{scopeName(scope)}</Text><ChevronDown size={16} color={c.green}/>
      </Pressable>
      <Pressable accessibilityRole="button" style={s.action} onPress={()=>setFilterOpen(true)}>
        <Text style={s.link}>{filtered?'Филтри •':'Филтри'}</Text>
      </Pressable>
    </View>}
    {filterOpen&&filters}
    {browse&&filtered&&<View style={s.summary}>
      <Text style={[s.body,{flex:1}]}>{[mode!=='retail'?modes[mode]:null,category!=='Всички'?category:null,available?'Налични':null,delivery?'Доставка':null].filter(Boolean).join(' · ')}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Нулирай филтрите" style={s.icon} onPress={()=>{setAvailable(false);setDelivery(false);setMode('retail');setCategory('Всички');setPreview(undefined)}}><X color={c.green} size={19}/></Pressable>
    </View>}
    {browse?<View style={[s.workspace,expanded&&{flexDirection:"row-reverse"}]} onLayout={e=>setSpace(e.nativeEvent.layout.height)}>
      {!expanded?<View style={s.directory}>{content}</View>:<>
        <View style={{flex:1,marginBottom:wide?0:collapsed}}>{map}</View>
        <ResultsSheet count={results.length} examples={examples} step={step} setStep={setStep} height={space} wide={wide}
          title={scopeName(scope)}>{content}</ResultsSheet>
      </>}
    </View>:favorites?<View style={s.directory}>{content}</View>:<View style={s.page}>
      {tab==='Профил'?<ScrollView contentContainerStyle={{gap:12,paddingBottom:24}}><AccountPanel/><TeamPanel/></ScrollView>:tab==='Добави'?<SellerTab/>:<RequestsTab/>}
    </View>}
    <View style={s.nav}>
      {tabs.map((t,i)=>{
        const Icon=icons[i],on=t===tab;
        return <Pressable key={t} accessibilityRole="tab" aria-selected={on} accessibilityState={{selected:on}}
          onPress={()=>navigate(t)} style={[s.navItem,on&&i!==2&&s.navActive]}>
          <View style={i===2?s.add:s.navIcon}><Icon size={i===2?27:23} strokeWidth={on?2.3:1.8} color={on&&i!==2?c.green:c.ink}/></View>
          <Text style={[s.navText,on&&s.green,{textAlign:"center"}]}>{t}</Text>
        </Pressable>
      })}
    </View>
    {places&&<Places nearby={places==='nearby'} farmers={market.farmers} scope={scope} counts={counts} close={()=>setPlaces(null)} choose={choose}/>}
    {product&&<ProductDetails item={product} {...actions} close={()=>setProduct(undefined)}
      seller={()=>{setProfile(product.seller);setProduct(undefined)}}/>}
    {!!profile&&<Modal transparent visible={!product} animationType="fade" onRequestClose={()=>setProfile(undefined)}>
      <SafeAreaView style={s.overlay}>
        <View style={[s.dialog,{height:height*0.85}]}>
          <View style={s.header}>
            <Text style={s.muted}>{examples?'Примерен профил':'Профил на производител'}</Text>
            <Pressable accessibilityLabel="Затвори" accessibilityRole="button" style={s.icon} onPress={()=>setProfile(undefined)}><X color={c.ink}/></Pressable>
          </View>
          <Catalogue {...actions} examples={examples} favorites items={market.offersFor(profile.sales==='wholesale'?'wholesale':'all',[profile])}
            scope={scope} sort="default" select={()=>{}} open={setProduct} reset={()=>{}}
            header={<View style={s.profileIntro}>
              <View style={s.farmHeading}><Text style={[s.heading,{flex:1}]}>{profile.name}</Text>{heart(profile)}</View>
              <Text style={s.body}>{profile.location} · {profile.sales==='wholesale'?'На едро':profile.sales==='both'?'На дребно и на едро':'На дребно'}</Text>
              <Text style={s.body}>{profile.description}</Text>
              <Text style={s.name}>Всички продукти</Text>
            </View>}/>
        </View>
      </SafeAreaView>
    </Modal>}
  </SafeAreaView>;
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:c.cream,width:'100%',maxWidth:1120,alignSelf:'center'},
  workspace:{flex:1,overflow:'hidden'},
  mapFrame:{marginBottom:0,overflow:'hidden',backgroundColor:c.sage},
  expand:{position:'absolute',top:10,right:12,width:48,height:48,alignItems:'center',justifyContent:'center',backgroundColor:c.white,borderRadius:8},
  viewSwitch:{flexDirection:'row',paddingHorizontal:18,backgroundColor:c.cream,borderBottomWidth:1,borderColor:c.border},
  viewLabel:{fontFamily:font.medium,fontSize:18,color:c.muted},
  viewLabelOn:{fontFamily:font.title,color:c.green},
  selection:{flexDirection:'row',alignItems:'center',paddingLeft:18,backgroundColor:c.sage},
  farmHeading:{flexDirection:'row',alignItems:'flex-start'},
  farmName:{fontFamily:font.title,fontSize:20,lineHeight:25,color:c.ink},
  farmLocation:{fontSize:14,lineHeight:20},
  farmHeart:{justifyContent:'flex-start',paddingTop:3},
  farmAction:{minHeight:48,justifyContent:'center',alignItems:'flex-start',backgroundColor:c.green,marginHorizontal:-14,paddingHorizontal:14,marginTop:8,borderBottomLeftRadius:11,borderBottomRightRadius:11},
  previews:{flexDirection:'row',gap:12,marginTop:8},
  preview:{flex:1,flexDirection:'row',alignItems:'center',gap:8,minHeight:60},
  thumbnail:{width:84,height:58,borderRadius:6,backgroundColor:c.white},
  previewName:{fontFamily:font.medium,fontSize:15,lineHeight:20,color:c.ink},
  previewPrice:{fontFamily:font.bold,fontSize:14,lineHeight:19,color:c.ink},
  profileIntro:{gap:10,paddingBottom:12},
  directory:{flex:1,minHeight:0,overflow:'hidden',backgroundColor:c.cream},
  section:{backgroundColor:c.cream,paddingHorizontal:18,paddingTop:12,paddingBottom:6},
  title:{fontFamily:font.bold,fontSize:16,color:c.green},
  sample:{fontFamily:font.regular,fontSize:12,color:c.muted,marginTop:2},
  dataNotice:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:18,backgroundColor:c.sage},
  segment:{flex:1,minHeight:48,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderColor:c.border},
  current:{borderColor:c.green,borderBottomWidth:3},
  tools:{flexDirection:'row',paddingHorizontal:18,alignItems:'center',gap:12},
  place:{flexDirection:'row',alignItems:'center',gap:6,flex:1,minHeight:52},
  summary:{backgroundColor:c.sage,paddingLeft:18,flexDirection:'row',alignItems:'center'},
  option:{flexDirection:'row',alignItems:'center',minHeight:50,paddingHorizontal:12,borderRadius:8,gap:10},
  apply:{minHeight:52,margin:16,backgroundColor:c.green,alignItems:'center',justifyContent:'center',borderRadius:8},

  header:{paddingHorizontal:16,minHeight:56,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:6,paddingVertical:4},
  masthead:{backgroundColor:c.green},
  searchBand:{backgroundColor:c.green,paddingHorizontal:16,paddingBottom:12},
  light:{color:c.white},
  brand:{flexShrink:1,flexDirection:'row',alignItems:'center',gap:8,minHeight:48},
  brandText:{flexShrink:1,fontFamily:font.title,color:c.white,fontSize:24,letterSpacing:-0.5},
  favorite:{flexDirection:'row',minHeight:48,minWidth:48,alignItems:'center',justifyContent:'center',gap:7},
  search:{backgroundColor:'white',borderWidth:1,borderColor:c.border,borderRadius:10,minHeight:50,flexDirection:'row',alignItems:'center',gap:9,paddingLeft:14},
  input:{flex:1,fontSize:16,fontFamily:font.regular,color:c.ink,minHeight:46,paddingRight:6},
  icon:{width:48,height:48,justifyContent:'center',alignItems:'center'},
  selected:{backgroundColor:c.sage,borderColor:'#9FB69A'},
  seller:{backgroundColor:'#FFFEFA',marginHorizontal:12,marginTop:12,paddingHorizontal:14,paddingTop:12,paddingBottom:0,borderRadius:12,borderWidth:1,borderColor:'#9CAE99'},
  highlight:{backgroundColor:'white',borderLeftColor:c.orange,borderLeftWidth:4},
  copy:{flex:1,gap:3},
  name:{fontFamily:font.title,fontSize:19,color:c.ink},
  location:{flexDirection:'row',gap:4,alignItems:'center'},
  muted:{fontSize:16,fontFamily:font.regular,color:c.muted},
  products:{color:c.green,fontFamily:font.medium,fontSize:16,lineHeight:23},
  green:{color:c.green,fontFamily:font.bold},
  link:{fontSize:16,color:c.green,fontFamily:font.bold},
  body:{fontSize:16,lineHeight:23,color:c.ink,fontFamily:font.regular},
  empty:{padding:18,gap:12},
  action:{minHeight:48,justifyContent:'center'},
  page:{flex:1,width:'100%',maxWidth:760,alignSelf:'center',padding:16,gap:8},
  heading:{fontSize:24,fontFamily:font.title,color:c.ink},
  nav:{backgroundColor:c.cream,borderTopWidth:1,borderColor:'#B9BEB2',justifyContent:'center',flexDirection:'row',paddingVertical:5},
  navActive:{borderTopColor:c.green},
  navItem:{borderTopWidth:2,borderTopColor:'transparent',flex:1,maxWidth:176,alignItems:'center',justifyContent:'flex-end',gap:3,minHeight:58},
  navText:{fontSize:13,color:c.ink,fontFamily:font.medium},
  navIcon:{height:34,justifyContent:'center'},
  add:{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:c.orange},
  overlay:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(30,40,30,0.38)',padding:12},
  dialog:{width:'100%',maxWidth:480,borderRadius:16,backgroundColor:c.cream},
  productRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',minHeight:48,borderTopWidth:1,borderColor:c.border},
});
