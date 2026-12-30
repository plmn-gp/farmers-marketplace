// The opening logo over the first screen on a cold start. The screen loads underneath, so this only covers
// what is left of one second; a tap skips it and reduced motion never sees it.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Pressable, StyleSheet } from 'react-native';
import { color as c, font } from '../theme';

const TOTAL = 1000, FADE = 200;
const started = Date.now();

export function Splash({ fontsReady }: { fontsReady: boolean }) {
  const [state, setState] = useState<'waiting' | 'shown' | 'gone'>('waiting');
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => { if (active) setState(reduced ? 'gone' : 'shown'); }, () => { if (active) setState('gone'); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (state !== 'shown') return;
    const fade = Animated.timing(opacity, { toValue: 0, duration: FADE, delay: Math.max(0, TOTAL - FADE - (Date.now() - started)), useNativeDriver: true });
    fade.start(({ finished }) => { if (finished) setState('gone'); });
    return () => fade.stop();
  }, [state, opacity]);
  if (state === 'gone') return null;
  return <Animated.View style={[s.cover, { opacity }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Местен пазар. Пропусни началния екран" style={s.fill} onPress={() => setState('gone')}>
      {state === 'shown' && <>
        <Image accessible={false} source={require('../../assets/images/agri-bg-mark.png')} style={s.mark}/>
        <Animated.Text style={[s.name, fontsReady && { fontFamily: font.title }]}>Местен пазар</Animated.Text>
      </>}
    </Pressable>
  </Animated.View>;
}

const s = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, backgroundColor: c.white },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Centred like the system splash in app.json, so the logo does not jump between the two.
  mark: { width: 118, height: 127 },
  name: { position: 'absolute', top: '50%', marginTop: 88, fontSize: 34, letterSpacing: -1, fontWeight: '700', color: c.brand },
});
