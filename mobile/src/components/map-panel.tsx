import { StyleSheet, Text, View } from 'react-native';
import type { MapPanelProps } from './map-panel.types';
import { regions } from '../data/regions';
export default function MapPanel({ selectedRegion }: MapPanelProps) {
  return <View style={styles.placeholder}><Text style={styles.title}>Карта на България</Text><Text style={styles.text}>Интерактивната карта е налична в Android/iOS development build.</Text><Text style={styles.text}>{regions.find((r) => r.code === selectedRegion)?.name ?? 'Всички области'}</Text></View>;
}
const styles = StyleSheet.create({placeholder:{height:252, backgroundColor:'#e4eee2', alignItems:'center',justifyContent:'center',padding:24,gap:12}, title:{fontSize:19,fontWeight:'700',color:'#214d35'},text:{color:'#40624a',textAlign:'center'}});
