import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Splash } from '../components/splash';
import { MarketProvider } from '../lib/market-context';
import { color } from '../theme';

export default function RootLayout() {
  const [ready,error]=useFonts({ InterRegular:Inter_400Regular, InterMedium:Inter_500Medium,
    InterSemiBold:Inter_600SemiBold, InterBold:Inter_700Bold });
  return <>
    <StatusBar style="dark"/>
    {(ready || error) && <MarketProvider>
      <Stack screenOptions={{headerShown:false,title:'Местен пазар',contentStyle:{backgroundColor:color.cream}}}/>
    </MarketProvider>}
    <Splash fontsReady={ready}/>
  </>;
}
