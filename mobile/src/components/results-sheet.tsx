import { Pressable } from './touch';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { color, text } from '../theme';
import { sellerCount } from '../lib/discovery';

import { sheetStep } from '../lib/interaction';
import { useReducedMotion } from './use-reduced-motion';

type Props = {
  step:number; setStep:(step:number)=>void; height:number; wide:boolean;
  title:string; count:number; examples:boolean; reset?:()=>void; children:ReactNode;
};

export const collapsed=84;
// Resting heights: only the title, a third of the screen, and everything under the search box.
export function sheetStops(height:number){
  const max=Math.max(collapsed,height-76);
  return [collapsed,Math.min(max,Math.max(220,Math.round(height*0.34))),max];
}

export function ResultsSheet({step,setStep,height,wide,title,count,examples,reset,children}:Props){
  const reduced=useReducedMotion();
  const [sheetHeight]=useState(()=>new Animated.Value(collapsed));
  const [dragging,setDragging]=useState(false);
  const [,mid,max]=sheetStops(height);
  const stops=useMemo(()=>[collapsed,mid,max],[mid,max]);
  useEffect(()=>{
    if(wide||dragging)return;
    const animation=Animated.timing(sheetHeight,{
      toValue:stops[step],duration:reduced?0:180,useNativeDriver:false,
    });
    animation.start();
    return ()=>animation.stop();
  },[step,stops,dragging,sheetHeight,reduced,wide]);
  const pan=useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponderCapture:(_,g)=>Math.abs(g.dy)>7 && Math.abs(g.dy)>Math.abs(g.dx),
    onPanResponderGrant:()=>{sheetHeight.stopAnimation();setDragging(true)},
    onPanResponderMove:(_,g)=>sheetHeight.setValue(Math.max(collapsed,Math.min(max,stops[step]-g.dy))),
    onPanResponderRelease:(_,g)=>{
      setStep(sheetStep(step,stops,g.dy,g.vy));
      setDragging(false);
    },
    onPanResponderTerminate:()=>setDragging(false),
  }),[setStep,step,stops,sheetHeight,max]);
  return <Animated.View style={[s.base,wide?s.sidebar:[s.sheet,{height:sheetHeight}]]}>
    <View {...(wide?{}:pan.panHandlers)} style={[s.head,Platform.OS==='web'?({touchAction:'none'} as ViewStyle & {touchAction:'none'}):undefined]}>
      {!wide&&<View style={s.handle}/>}
      <Pressable disabled={wide} accessibilityRole={wide?'header':'button'}
        accessibilityLabel={title+', '+sellerCount(count)} accessibilityState={{expanded:wide||step>0}}
        onPress={()=>{if(!dragging)setStep((step+1)%3)}} style={s.place}>
        <Text style={text.sub} numberOfLines={1}>{title}</Text>
        <Text style={text.secondary}>{sellerCount(count)}{examples?', примерни данни':''}</Text>
      </Pressable>
      {reset&&<Pressable accessibilityRole="button" style={s.reset} onPress={reset}><Text style={text.link}>Цялата страна</Text></Pressable>}
    </View>
    {(wide||step>0||dragging)&&children}
  </Animated.View>;
}
const s=StyleSheet.create({
  base:{backgroundColor:color.cream,overflow:'hidden'},
  sidebar:{width:350,borderRightColor:color.border,borderRightWidth:1},
  sheet:{position:'absolute',bottom:0,left:0,right:0,borderTopLeftRadius:16,borderTopRightRadius:16,boxShadow:'0px -2px 6px rgba(32,40,32,0.12)'},
  handle:{width:42,height:4,backgroundColor:'#A7AC9E',borderRadius:2,position:'absolute',top:8,left:'50%',marginLeft:-21},
  head:{flexDirection:'row',alignItems:'center',gap:10,minHeight:collapsed,paddingHorizontal:16,paddingTop:14,paddingBottom:6,borderBottomWidth:1,borderColor:color.border},
  place:{flex:1,minHeight:48,justifyContent:'center'},
  reset:{minHeight:48,justifyContent:'center'},
});
