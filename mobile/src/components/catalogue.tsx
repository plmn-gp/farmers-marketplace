import { useRef, useState, type ReactNode } from 'react';
import { FlatList, Image, Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color as c, font } from '../theme';
import { type Listing, type Sort, money, price, quantity } from '../lib/catalogue';
import { distance, type Scope } from '../lib/discovery';
import { Pressable } from './touch';
import { Heart, X, ChevronDown, Minus, Plus } from './icons';
import credits from '../../assets/products/credits.json';
import { basket, canRequest } from '../lib/basket';
import { ReportLink } from './report';

const photos:Record<string,number>={
  Apple:require('../../assets/products/Apple.jpg'),
  Apricot:require('../../assets/products/Apricot.jpg'),
  Bell_pepper:require('../../assets/products/Bell_pepper.jpg'),
  Butter:require('../../assets/products/Butter.jpg'),
  Cantaloupe:require('../../assets/products/Cantaloupe.jpg'),
  Carrot:require('../../assets/products/Carrot.jpg'),
  Cherry:require('../../assets/products/Cherry.jpg'),
  Chicken_as_food:require('../../assets/products/Chicken_as_food.jpg'),
  Common_fig:require('../../assets/products/Common_fig.jpg'),
  Cottage_cheese:require('../../assets/products/Cottage_cheese.jpg'),
  Cucumber:require('../../assets/products/Cucumber.jpg'),
  Egg_as_food:require('../../assets/products/Egg_as_food.jpg'),
  Eggplant:require('../../assets/products/Eggplant.jpg'),
  Feta:require('../../assets/products/Feta.jpg'),
  Goat_cheese:require('../../assets/products/Goat_cheese.jpg'),
  Grape:require('../../assets/products/Grape.jpg'),
  Honey:require('../../assets/products/Honey.jpg'),
  Kashkaval:require('../../assets/products/Kashkaval.jpg'),
  Peach:require('../../assets/products/Peach.jpg'),
  Pear:require('../../assets/products/Pear.jpg'),
  Plum:require('../../assets/products/Plum.jpg'),
  Potato:require('../../assets/products/Potato.jpg'),
  Tomato:require('../../assets/products/Tomato.jpg'),
  Watermelon:require('../../assets/products/Watermelon.jpg'),
  Yogurt:require('../../assets/products/Yogurt.jpg'),
  Zucchini:require('../../assets/products/Zucchini.jpg'),
};
export const listingImage=(p:Listing)=>p.photoUrl?{uri:p.photoUrl}:photos[p.photo];

type Actions={saved:string[];toggle:(id:string)=>void};
function Favorite({item,saved,toggle}:Actions & {item:Listing}){
  const on=saved.includes(item.id);
  return <Pressable accessibilityRole="button" accessibilityState={{selected:on}}
    accessibilityLabel={(on?'Премахни от любими ':'Запази ')+item.name+' · '+item.seller.name}
    onPress={()=>toggle(item.id)} style={s.icon}>
    <Heart size={22} color={c.green} fill={on?c.green:'transparent'}/>
  </Pressable>;
}
const labels={default:'По съответствие',nearest:'Най-близки',newest:'Най-нови',price:'Цена по мерна единица'};
type Props=Actions & {items:Listing[];scope:Scope;open:(item:Listing)=>void;reset:()=>void;
  sort:Sort;select:(key:Sort)=>void;favorites?:boolean;examples:boolean;header?:ReactNode;scrollEnabled?:boolean;seller?:(farmer:Listing['seller'])=>void;getScrollOffset?:()=>number;onScrollOffset?:(offset:number)=>void};

export function Catalogue({items,scope,open,reset,sort,select,favorites,examples,header,seller,scrollEnabled=true,getScrollOffset=()=>0,onScrollOffset,...actions}:Props){
  const [menu,setMenu]=useState(false);
  const list=useRef<FlatList<Listing>>(null);
  const restored=useRef(false);
  return <FlatList scrollEnabled={scrollEnabled} testID="product-results" ref={list} style={{flex:1}} data={items} numColumns={2} keyExtractor={p=>p.id}
    keyboardShouldPersistTaps="handled" columnWrapperStyle={{gap:12,paddingHorizontal:16}} contentContainerStyle={{paddingBottom:24}}
    scrollEventThrottle={100} onScroll={e=>{if(restored.current)onScrollOffset?.(e.nativeEvent.contentOffset.y)}}
    onContentSizeChange={()=>{if(!restored.current){const offset=getScrollOffset();if(offset)list.current?.scrollToOffset({offset,animated:false});restored.current=true}}}
    ListHeaderComponent={<>
      {header}
      <View style={[s.row,{paddingHorizontal:16}]}>
        <Text style={s.info}>{items.length} {items.length===1?'продукт':'продукта'}</Text>
        {!favorites&&<Pressable style={[s.row,{flexShrink:1}]} accessibilityRole="button" accessibilityState={{expanded:menu}}
          onPress={()=>setMenu(!menu)}><Text style={[s.link,{flexShrink:1}]}>{labels[sort]}</Text><ChevronDown size={16} color={c.green}/></Pressable>}
      </View>
      {menu&&(Object.keys(labels) as Sort[]).map(key=><Pressable key={key} style={s.line}
        accessibilityRole="radio" accessibilityState={{checked:key===sort}}
        onPress={()=>{setMenu(false);select(key)}}>
        <Text style={s.link}>{labels[key]}{key==='nearest'&&scope.kind!=='near'?' · Избери район':''}</Text>
      </Pressable>)}
      {examples&&<Text style={[s.info,{marginBottom:12}]}>Примерни обяви</Text>}
    </>}
    ListEmptyComponent={<View style={{gap:12}}>
      <Text style={s.name}>{favorites?'Няма запазени продукти':'Няма намерени продукти'}</Text>
      {!favorites&&<Pressable style={s.line} accessibilityRole="button" onPress={reset}><Text style={s.link}>Изчисти търсенето и филтрите</Text></Pressable>}
    </View>}
    renderItem={({item:p})=><View style={s.tile}>
      <Pressable accessibilityRole="button" style={{gap:4}} onPress={()=>open(p)}>
        <View style={s.cardPhoto}><Image source={listingImage(p)} style={s.picture}/></View>
        <View style={s.cardCopy}><Text style={s.name}>{p.name}</Text>
        <Text style={s.amount}>{price(p)}</Text>
        {p.wholesale&&<Text style={s.link}>От {quantity(p,p.minimum)}</Text>}
        {!p.available&&<Text style={s.info}>Изчерпано</Text>}</View>
      </Pressable>
      {seller&&<Pressable accessibilityRole="button" accessibilityLabel={'Профил на '+p.seller.name} style={s.sellerLink} onPress={()=>seller(p.seller)}><Text style={s.sellerName}>{p.seller.name}</Text></Pressable>}
      <Text style={[s.info,s.tileLocation]}>{p.seller.location}{scope.kind==='near'?' · '+distance(scope.center,p.seller.coordinates).toLocaleString('bg',{maximumFractionDigits:1})+' км':''}</Text>
      <View style={{position:'absolute',right:5,top:5}}><Favorite item={p} {...actions}/></View>
    </View>}/>;
}

export function ProductDetails({item:p,close,seller,...actions}:Actions & {item:Listing;close:()=>void;seller:()=>void}){
  const [count,setCount]=useState(p.minimum);
  const [added,setAdded]=useState(false);
  const credit=credits[p.photo as keyof typeof credits];
  return <Modal animationType="slide" onRequestClose={close}>
    <SafeAreaView style={{flex:1,backgroundColor:c.cream}}>
      <View style={{width:'100%',maxWidth:620,alignSelf:'center',flex:1,paddingHorizontal:16}}>
        <View style={s.row}>
          <Pressable accessibilityLabel="Затвори" accessibilityRole="button" style={s.icon} onPress={close}><X color={c.ink}/></Pressable>
          <Text style={s.info}>{p.sample?'Примерна обява':''}</Text><Favorite item={p} {...actions}/>
        </View>
        <ScrollView contentContainerStyle={{gap:12,paddingVertical:14}}>
          <View style={s.photo}><Image style={s.picture} source={p.photoUrl?{uri:p.photoUrl}:photos[p.photo]} resizeMode="contain"/></View>
          <Text style={s.amount}>{p.name} · {price(p)}</Text>
          <Text style={s.info}>{p.available?'В наличност':'Изчерпано'} · {new Date(p.updated).toLocaleDateString('bg-BG')}</Text>
          <Pressable style={s.line} accessibilityRole="button" onPress={seller}>
            <Text style={s.link}>{p.seller.name} · {p.seller.location} ›</Text>
          </Pressable>
          <Text style={s.info}>{p.wholesale?'На едро от '+quantity(p,p.minimum):p.seller.sales==='both'?'На дребно · Предлага се и на едро':'На дребно'}</Text>
          <Text style={s.info}>{p.delivery?'Вземане на място или доставка':'Вземане на място'}</Text>
          {p.available&&<View style={[s.row,s.line]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Намали" disabled={count<=p.minimum} style={s.icon} onPress={()=>setCount(count-1)}><Minus color={count<=p.minimum?c.border:c.green}/></Pressable>
            <Text style={s.name}>{quantity(p,count)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Увеличи" style={s.icon} onPress={()=>setCount(count+1)}><Plus color={c.green}/></Pressable>
            <Text style={[s.amount,{flexShrink:1}]}>{money(p.cents*count)}</Text>
          </View>}
          {canRequest(p)&&p.available?<>
            <Pressable accessibilityRole="button" style={s.add} onPress={()=>{basket.add(p,count);setAdded(true)}}>
              <Text style={s.addText}>{added?'Добавено · добави още':'Добави в кошницата'}</Text>
            </Pressable>
            {added&&<Text style={s.info}>Кошницата е в таб „Заявки“. Оттам изпращаш заявка до фермата.</Text>}
          </>:<Text style={s.info}>{p.sample?'Демонстрационни данни. Заявки не се приемат.':'Продуктът е изчерпан.'}</Text>}
          {canRequest(p)&&<View style={{flexDirection:'row',flexWrap:'wrap',columnGap:20}}>
            <ReportLink type="listing" id={p.id} label="Докладвай обявата"/>
            <ReportLink type="farm" id={p.seller.id} label="Докладвай фермата"/>
          </View>}
          {!p.photoUrl&&<>
            <Text style={s.info}>Снимка · {credit.author}</Text>
            <Text style={s.link} accessibilityRole="link" onPress={()=>Linking.openURL(credit.source)}>Wikimedia Commons · {credit.lic}</Text>
            {'licenseUrl' in credit&&<Text style={s.link} accessibilityRole="link" onPress={()=>Linking.openURL(credit.licenseUrl)}>Лиценз</Text>}
          </>}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}
const s=StyleSheet.create({
  tile:{flex:1,maxWidth:'50%',marginBottom:12,backgroundColor:'#FFFEFA',borderWidth:1,borderColor:c.border,borderRadius:10,overflow:'hidden'},
  cardPhoto:{width:'100%',aspectRatio:1.5,backgroundColor:'#EFF0E8'},
  cardCopy:{paddingHorizontal:10,paddingTop:6,gap:3},
  sellerLink:{minHeight:48,justifyContent:'center',paddingHorizontal:10},
  sellerName:{fontSize:14,lineHeight:19,color:c.green,fontFamily:font.bold,textDecorationLine:'underline'},
  tileLocation:{paddingHorizontal:10,paddingBottom:10,fontSize:13,lineHeight:18},
  add:{minHeight:52,borderRadius:8,backgroundColor:c.orange,alignItems:'center',justifyContent:'center'},
  addText:{fontFamily:font.bold,fontSize:16,color:c.ink},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6,minHeight:48},
  line:{borderTopWidth:1,borderColor:c.border,minHeight:48,justifyContent:'center',paddingVertical:8},
  picture:{width:'100%',height:'100%'},
  photo:{width:'100%',overflow:'hidden',aspectRatio:1,borderRadius:8,backgroundColor:c.white,marginBottom:4},
  info:{fontFamily:font.regular,fontSize:15,color:c.muted},
  name:{fontFamily:font.title,fontSize:18,color:c.ink},
  link:{fontFamily:font.bold,fontSize:16,color:c.green},
  amount:{fontFamily:font.title,fontSize:19,color:c.ink},
  icon:{width:48,height:48,borderRadius:24,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},
});
