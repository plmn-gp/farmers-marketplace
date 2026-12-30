import { useState } from 'react';
import { FlatList, Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color as c, font } from '../theme';
import { type Listing, type Sort, money, price, quantity } from '../lib/catalogue';
import { distance, type Scope } from '../lib/discovery';
import { Pressable } from './touch';
import { Heart, X, ChevronDown, Minus, Plus } from './icons';
import credits from '../../assets/products/credits.json';
import { basket, canRequest } from '../lib/basket';
import { ReportLink } from './report';
import { ProductPhoto } from './photo';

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
  sort:Sort;select:(key:Sort)=>void;favorites?:boolean;examples:boolean};

export function Catalogue({items,scope,open,reset,sort,select,favorites,examples,...actions}:Props){
  const [menu,setMenu]=useState(false);
  return <FlatList style={{flex:1}} data={items} numColumns={2} keyExtractor={p=>p.id}
    keyboardShouldPersistTaps="handled" columnWrapperStyle={{gap:12}} contentContainerStyle={{paddingBottom:24}}
    ListHeaderComponent={<>
      <View style={s.row}>
        <Text style={s.info}>{items.length} {items.length===1?'обява':'обяви'}</Text>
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
    renderItem={({item:p})=><View style={{flex:1,maxWidth:'50%',marginBottom:20}}>
      <Pressable accessibilityRole="button" style={{gap:4}} onPress={()=>open(p)}>
        <ProductPhoto item={p} style={s.photo}/>
        <Text style={s.name}>{p.name}</Text>
        <Text style={s.amount}>{price(p)}</Text>
        <Text style={s.info}>{p.seller.location}{scope.kind==='near'?' · '+distance(scope.center,p.seller.coordinates).toLocaleString('bg',{maximumFractionDigits:1})+' км':''}</Text>
        {p.wholesale&&<Text style={s.link}>От {quantity(p,p.minimum)}</Text>}
        {!p.available&&<Text style={s.info}>Изчерпано</Text>}
      </Pressable>
      <View style={{position:'absolute',right:5,top:5}}><Favorite item={p} {...actions}/></View>
    </View>}/>;
}

export function ProductDetails({item:p,close,seller,...actions}:Actions & {item:Listing;close:()=>void;seller:()=>void}){
  const [count,setCount]=useState(p.minimum);
  const [added,setAdded]=useState(false);
  const credit=credits[p.photo as keyof typeof credits] as typeof credits[keyof typeof credits]|undefined;
  return <Modal animationType="slide" onRequestClose={close}>
    <SafeAreaView style={{flex:1,backgroundColor:c.cream}}>
      <View style={{width:'100%',maxWidth:620,alignSelf:'center',flex:1,paddingHorizontal:16}}>
        <View style={s.row}>
          <Pressable accessibilityLabel="Затвори" accessibilityRole="button" style={s.icon} onPress={close}><X color={c.ink}/></Pressable>
          <Text style={s.info}>{p.sample?'Примерна обява':''}</Text><Favorite item={p} {...actions}/>
        </View>
        <ScrollView contentContainerStyle={{gap:12,paddingVertical:14}}>
          <ProductPhoto item={p} style={s.photo}/>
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
          {!p.photoUrl&&credit&&<>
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
  add:{minHeight:52,borderRadius:8,backgroundColor:c.orange,alignItems:'center',justifyContent:'center'},
  addText:{fontFamily:font.bold,fontSize:16,color:c.ink},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6,minHeight:48},
  line:{borderTopWidth:1,borderColor:c.border,minHeight:48,justifyContent:'center',paddingVertical:8},
  photo:{width:'100%',overflow:'hidden',aspectRatio:1,borderRadius:8,backgroundColor:c.white,marginBottom:4},
  info:{fontFamily:font.regular,fontSize:15,color:c.muted},
  name:{fontFamily:font.bold,fontSize:17,color:c.ink},
  link:{fontFamily:font.bold,fontSize:16,color:c.green},
  amount:{fontFamily:font.title,fontSize:19,color:c.ink},
  icon:{width:48,height:48,borderRadius:24,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},
});
