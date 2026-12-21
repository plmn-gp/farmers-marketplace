import { Pressable } from './touch';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LocateFixed, X } from './icons';
import { farmers as fixtureFarmers, type Farmer } from '../data/farmers';
import { regions } from '../data/regions';
import { sellerCount, type Scope } from '../lib/discovery';
import { color, font } from '../theme';

const radii=[5,10,25,50,100];
type Props={ scope:Scope; nearby:boolean; farmers?:Farmer[]; counts:Record<string,number>; close:()=>void; choose:(s:Scope)=>void };

export function Places({scope,nearby,farmers=fixtureFarmers,counts,close,choose}:Props){
  const towns=[...farmers].sort((a,b)=>a.location.localeCompare(b.location,'bg'));
  const [radius,setRadius]=useState(scope.kind==='near'?scope.radius:25);
  const [message,setMessage]=useState('');
  const [waiting,setWaiting]=useState(false);
  const [useTown,setTown]=useState(nearby);
  // A slow permission dialog must never override a later choice of town or province.
  const pending = useRef(0);
  useEffect(() => () => { pending.current++; }, []);
  function cancelGps() {
    pending.current++;
    setWaiting(false);
    setMessage('');
  }
  async function gps() {
    const request = ++pending.current;
    setMessage('');
    setWaiting(true);
    try {
      if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExpoLocation')) {
        setMessage('GPS не е наличен в тази версия. Избери населено място от списъка.');
        return;
      }
      const Location = await import('expo-location');
      if (request !== pending.current) return;
      const result = await Location.requestForegroundPermissionsAsync();
      if (request !== pending.current) return;
      if (!result.granted) {
        setMessage('Нямаме достъп до местоположението ти. Избери населено място.');
        return;
      }
      const {coords} = await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      if (request === pending.current) {
        choose({kind:'near',name:'Около мен',center:[coords.longitude,coords.latitude],radius});
      }
    } catch {
      if (request === pending.current) setMessage('Не успяхме да определим местоположението ти. Избери населено място.');
    } finally {
      if (request === pending.current) setWaiting(false);
    }
  }
  return <Modal transparent animationType="fade" onRequestClose={close}>
    <SafeAreaView style={s.overlay}>
      <View style={s.panel}>
        <View style={s.row}>
          <Text style={s.heading}>Къде търсиш?</Text>
          <Pressable style={s.close} accessibilityLabel="Затвори" accessibilityRole="button" onPress={close}><X color={color.ink}/></Pressable>
        </View>
        <View style={s.row}>
          {['Област','В радиус'].map((l,i)=><Pressable key={l} style={[s.tab,useTown===!!i&&s.on]} onPress={()=>{cancelGps();setTown(!!i)}}><Text style={s.green}>{l}</Text></Pressable>)}
        </View>
        {useTown&&<>
          <View style={s.row}>{radii.map(r=><Pressable key={r} accessibilityState={{selected:r===radius}} style={[s.tab,r===radius&&s.selected]} onPress={()=>{cancelGps();setRadius(r)}}><Text style={s.km}>{r} км</Text></Pressable>)}</View>
          <Pressable disabled={waiting} style={s.gps} onPress={gps}><LocateFixed size={19} color="white"/><Text style={s.gpsText}>{waiting?'Търсене…':'Моето местоположение'}</Text></Pressable>
          {!!message&&<Text accessibilityLiveRegion="polite" style={s.muted}>{message}</Text>}
          {scope.kind==='near'&&<Pressable style={s.row} onPress={()=>choose({...scope,radius})}><Text style={s.green}>Обнови радиуса · {scope.name}</Text></Pressable>}
          <Text style={s.muted}>Или избери населено място</Text>
        </>}
        <ScrollView key={String(useTown)}>
          {!useTown&&<Pressable style={s.row} onPress={()=>choose({kind:'country'})}><Text style={s.green}>Цяла България</Text></Pressable>}
          {useTown?towns.map(f=><Pressable key={f.id} style={s.row} onPress={()=>choose({kind:'near',name:f.location,center:f.coordinates,radius})}><Text style={s.body}>{f.location}</Text></Pressable>):
            regions.map(r=><Pressable key={r.code} style={s.row} onPress={()=>choose({kind:'region',code:r.code})}>
              <Text style={s.body}>{r.name}</Text><Text style={s.muted}>{sellerCount(counts[r.code]??0)}</Text>
            </Pressable>)}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}
const s=StyleSheet.create({
  overlay:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'rgba(30,40,30,0.38)',padding:12},
  panel:{maxWidth:470,width:'100%',maxHeight:'90%',backgroundColor:color.cream,padding:16,borderRadius:16},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:50,borderBottomWidth:1,borderColor:color.border},
  heading:{fontFamily:font.title,fontSize:22,color:color.ink},
  close:{minHeight:48,width:48,alignItems:'center',justifyContent:'center'},
  tab:{flex:1,minHeight:48,justifyContent:'center',alignItems:'center'},
  on:{borderBottomWidth:3,borderColor:color.green},
  selected:{backgroundColor:color.sage,borderRadius:8},
  km:{fontFamily:font.bold,fontSize:16,color:color.green},
  green:{fontFamily:font.bold,color:color.green,fontSize:15},
  muted:{fontFamily:font.regular,fontSize:15,color:color.muted,paddingVertical:8},
  body:{fontSize:16,fontFamily:font.medium,color:color.ink},
  gps:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,backgroundColor:color.green,borderRadius:8,minHeight:48,marginTop:12},
  gpsText:{color:'white',fontFamily:font.bold,fontSize:15},
});
