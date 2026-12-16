import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapPanel from '../components/map-panel';
import { categories, farmers, type Category, type Farmer } from '../data/farmers';
import { regions } from '../data/regions';
import { filterFarmers } from '../lib/search';

export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('Всички');
  const [region, setRegion] = useState<string | null>(null);
  const [regionPickerOpen, setRegionPickerOpen] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const results = useMemo(() => filterFarmers(farmers, query, category, region), [query, category, region]);
  const regionName = regions.find(r => r.code === region)?.name ?? 'Цяла България';
  const selectFarmer = (id: string) => setSelectedFarmer(farmers.find(f => f.id === id) ?? null);
  const clear = () => { setQuery(''); setCategory('Всички'); setRegion(null); };

  const header = <View style={styles.content}>
    <View style={styles.topline}><Text style={styles.brand}>Farmers Marketplace</Text><Text style={styles.demo}>ДЕМО</Text></View>
    <Text style={styles.heading}>Местни продукти, близо до теб.</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="Потърси мед, сирене, домати…" placeholderTextColor="#77907c" style={styles.search} accessibilityLabel="Търсене на производители и продукти" returnKeyType="search" />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
      {categories.map(c => <Pressable key={c} accessibilityRole="button" accessibilityState={{selected:category === c}} style={[styles.chip, category===c && styles.chipSelected]} onPress={() => setCategory(c)}><Text style={[styles.chipText, category===c && styles.chipTextSelected]}>{c}</Text></Pressable>)}
    </ScrollView>
    <View style={styles.mapCard}>
      <View style={styles.mapHeader}><Text style={styles.mapHeading}>Избери област</Text><Pressable accessibilityRole="button" accessibilityLabel="Избор на област" onPress={() => setRegionPickerOpen(true)} style={styles.regionButton}><Text numberOfLines={1} style={styles.regionButtonText}>{regionName} ▾</Text></Pressable></View>
      <MapPanel selectedRegion={region} farmers={results} onSelectRegion={(code) => setRegion(previous => previous===code ? null : code)} onSelectFarmer={selectFarmer}/>
      <Text style={styles.mapFootnote}>Граници: geoBoundaries / Wikimedia, 2019</Text>
    </View>
    <View style={styles.sectionHeader}><View><Text style={styles.sectionTitle}>Производители</Text><Text style={styles.sectionSubtitle}>{results.length} примерни резултата</Text></View><Pressable accessibilityRole="button" onPress={clear}><Text style={styles.clear}>Изчисти</Text></Pressable></View>
  </View>;

  return <SafeAreaView style={styles.safe}>
    <FlatList data={results} keyExtractor={f=>f.id} ListHeaderComponent={header} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list} ListEmptyComponent={<View style={styles.empty}><Text style={styles.cardName}>Няма резултати</Text><Text style={styles.muted}>Избери друга област или категория.</Text><Pressable onPress={clear}><Text style={styles.clear}>Покажи всички</Text></Pressable></View>} renderItem={({item}) => <Pressable accessibilityRole="button" onPress={() => setSelectedFarmer(item)} style={styles.card}>
      <View style={styles.cardIcon}><Text style={styles.cardIconText}>{item.categories.includes('Мед') ? 'М' : item.categories.includes('Млечни продукти') ? 'С' : item.categories.includes('Яйца и месо') ? 'Я' : 'З'}</Text></View>
      <View style={styles.cardContent}><Text style={styles.cardName}>{item.name}</Text><Text style={styles.muted}>{item.location}</Text><Text style={styles.products} numberOfLines={2}>{item.products.join(' · ')}</Text></View><Text style={styles.arrow}>›</Text>
    </Pressable>}/>
    <Modal visible={regionPickerOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setRegionPickerOpen(false)}><SafeAreaView style={styles.modal}><View style={styles.modalHeader}><Text style={styles.sectionTitle}>Област</Text><Pressable onPress={() => setRegionPickerOpen(false)}><Text style={styles.clear}>Затвори</Text></Pressable></View><FlatList data={[{code:null,name:'Цяла България'},...regions]} keyExtractor={r=>r.code ?? 'all'} renderItem={({item})=><Pressable style={styles.regionRow} onPress={()=>{setRegion(item.code);setRegionPickerOpen(false);}}><Text style={styles.cardName}>{item.name}</Text>{region===item.code && <Text style={styles.clear}>✓</Text>}</Pressable>}/></SafeAreaView></Modal>
    <Modal visible={Boolean(selectedFarmer)} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setSelectedFarmer(null)}><SafeAreaView style={styles.modal}><View style={styles.modalHeader}><Text style={styles.demo}>ПРИМЕРЕН ПРОФИЛ</Text><Pressable onPress={()=>setSelectedFarmer(null)}><Text style={styles.clear}>Затвори</Text></Pressable></View>{selectedFarmer && <View style={styles.details}><Text style={styles.heading}>{selectedFarmer.name}</Text><Text style={styles.muted}>{selectedFarmer.location}</Text><Text style={styles.description}>{selectedFarmer.description}</Text><Text style={styles.sectionTitle}>Продукти</Text>{selectedFarmer.products.map(product=><View key={product} style={styles.regionRow}><Text style={styles.cardName}>{product}</Text></View>)}<Text style={styles.sectionSubtitle}>Фиктивни данни за тестване; няма реални контакти или поръчки.</Text></View>}</SafeAreaView></Modal>
  </SafeAreaView>;
}
const colors = { ink:'#18392a', green:'#285b38', muted:'#6f8174', bg:'#f6f7f2', border:'#e2e8de' };
const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.bg},list:{paddingBottom:30},content:{paddingHorizontal:18,paddingTop:14},topline:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:15},brand:{fontWeight:'700',fontSize:15,color:colors.green},demo:{fontSize:10,fontWeight:'700',letterSpacing:1.5,color:'#6e876d'},heading:{fontSize:32,fontWeight:'800',lineHeight:36,letterSpacing:-1.1,color:colors.ink,marginBottom:18},search:{height:52,borderWidth:1,borderColor:colors.border,backgroundColor:'#fff',borderRadius:16,paddingHorizontal:14,fontSize:15,color:colors.ink},chips:{gap:8,paddingVertical:13},chip:{paddingHorizontal:15,paddingVertical:10,borderRadius:20,backgroundColor:'#e9eee5'},chipSelected:{backgroundColor:colors.green},chipText:{fontSize:13,fontWeight:'600',color:colors.green},chipTextSelected:{color:'#fff'},mapCard:{backgroundColor:'#fff',borderWidth:1,borderColor:colors.border,borderRadius:20,overflow:'hidden'},mapHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:12,gap:8},mapHeading:{fontSize:15,fontWeight:'700',color:colors.ink},regionButton:{maxWidth:'57%',paddingHorizontal:10,paddingVertical:7,borderRadius:12,backgroundColor:'#edf2e8'},regionButtonText:{fontSize:12,fontWeight:'600',color:colors.green},mapFootnote:{fontSize:10,color:colors.muted,paddingHorizontal:12,paddingVertical:8},sectionHeader:{marginTop:22,marginBottom:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},sectionTitle:{fontSize:20,fontWeight:'800',color:colors.ink},sectionSubtitle:{fontSize:12,color:colors.muted,marginTop:4},clear:{color:colors.green,fontSize:14,fontWeight:'700',paddingVertical:6},card:{marginHorizontal:18,marginBottom:10,padding:13,borderWidth:1,borderColor:colors.border,borderRadius:17,backgroundColor:'#fff',flexDirection:'row',alignItems:'center',gap:13},cardIcon:{width:54,height:54,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:'#e3edd8'},cardIconText:{fontSize:23,fontWeight:'800',color:colors.green},cardContent:{flex:1,gap:3},cardName:{fontSize:16,fontWeight:'700',color:colors.ink},muted:{fontSize:13,color:colors.muted},products:{fontSize:13,color:colors.green,fontWeight:'500'},arrow:{fontSize:25,color:colors.muted},empty:{margin:18,backgroundColor:'#fff',padding:22,borderRadius:16,gap:8},modal:{flex:1,paddingHorizontal:20,backgroundColor:colors.bg},modalHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:16},regionRow:{paddingVertical:16,borderBottomWidth:1,borderBottomColor:colors.border,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},details:{paddingVertical:18,gap:12},description:{fontSize:16,lineHeight:24,color:colors.ink}
});
