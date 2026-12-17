import { useMemo, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from './icons';
import { color, font } from '../theme';
import { sellerCount } from '../lib/discovery';

type Props = {
  step:number; setStep:(step:number)=>void; height:number; wide:boolean;
  title:string; count:number; children:ReactNode;
};

export const collapsed=78;

export function ResultsSheet({step,setStep,height,wide,title,count,children}:Props){
  const [offset,setOffset]=useState(0);
  const [dragged,setDragged]=useState(false);
  const mid=Math.min(height,Math.max(220,Math.round(height*0.49)));
  const stops=useMemo(()=>[collapsed,mid,Math.max(collapsed,height-4)],[mid,height]);
  const pan=useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponder:(_,g)=>Math.abs(g.dy)>5,
    onPanResponderGrant:()=>{setDragged(true)},
    onPanResponderMove:(_,g)=>setOffset(-g.dy),
    onPanResponderRelease:(_,g)=>{
      const target=stops[step]-g.dy;
      const nearest=stops.reduce((best,n,i)=>Math.abs(n-target)<Math.abs(stops[best]-target)?i:best,step);
      const next=Math.abs(g.dy)>30&&nearest===step?step-Math.sign(g.dy):nearest;
      setOffset(0);setStep(Math.max(0,Math.min(2,next)));
      setTimeout(()=>{setDragged(false)},80);
    },
    onPanResponderTerminate:()=>{setDragged(false);setOffset(0)},
  }),[setStep,step,stops]);
  return <View style={[s.base,wide?s.sidebar:[s.sheet,{height:Math.max(collapsed,Math.min(stops[2],stops[step]+offset))}]]}>
    <View {...(wide?{}:pan.panHandlers)} style={{touchAction:'none'}}>
      <Pressable disabled={wide} accessibilityRole={wide?'header':'button'}
        accessibilityLabel={title+', '+sellerCount(count)} accessibilityState={{expanded:wide||step>0}}
        onPress={()=>{if(!dragged)setStep((step+1)%3)}} style={s.head}>
        {!wide&&<View style={s.handle}/>}
        <View style={{flex:1}}>
          <Text style={s.title} numberOfLines={1}>{title}</Text>
          <Text style={s.sub}>{sellerCount(count)} · Примерни данни</Text>
        </View>
        {!wide&&(step===2?<ChevronDown color={color.green}/>:<ChevronUp color={color.green}/>)}
      </Pressable>
    </View>
    {(wide||step>0||offset>0)&&children}
  </View>;
}
const s=StyleSheet.create({
  base:{backgroundColor:color.cream,overflow:'hidden'},
  sidebar:{width:350,borderRightColor:color.border,borderRightWidth:1},
  sheet:{position:'absolute',bottom:0,left:0,right:0,borderTopLeftRadius:16,borderTopRightRadius:16,boxShadow:'0px -2px 6px rgba(32,40,32,0.12)'},
  handle:{width:42,height:4,backgroundColor:'#A7AC9E',borderRadius:2,position:'absolute',top:7,alignSelf:'center',left:'45%'},
  head:{flexDirection:'row',alignItems:'center',minHeight:collapsed,paddingHorizontal:18,paddingTop:7,borderBottomWidth:1,borderColor:color.border},
  title:{fontFamily:font.title,fontSize:19,color:color.ink},
  sub:{fontFamily:font.regular,fontSize:13,color:color.muted,marginTop:3},
});
