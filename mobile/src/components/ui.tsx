// Small pieces shared by the screens.
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Crate } from './drawings';
import { ArrowLeft, Minus, Plus, X } from './icons';
import { Pressable } from './touch';
import { color as c, text } from '../theme';

// A screen opened straight from a link has nothing to go back to.
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

type Tone = 'primary' | 'orange' | 'plain' | 'danger';
export function Button({ label, onPress, tone = 'primary', busy, disabled, style }:
  { label: string; onPress: () => void; tone?: Tone; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(busy || disabled), busy: !!busy }} disabled={busy || disabled}
    onPress={onPress} style={[s.button, s[tone], (busy || disabled) && { opacity: 0.7 }, style]}>
    {busy ? <ActivityIndicator accessibilityLabel={label} color={tone === 'primary' ? c.white : c.green}/>
      : <Text style={[text.strong, { textAlign: 'center' }, tone === 'primary' && { color: c.white }, tone === 'plain' && { color: c.green }, tone === 'danger' && { color: c.danger }]}>{label}</Text>}
  </Pressable>;
}

export function IconButton({ label, onPress, children, expanded, style }:
  { label: string; onPress: () => void; children: ReactNode; expanded?: boolean; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={expanded === undefined ? undefined : { expanded }}
    style={[s.icon, style]} onPress={onPress}>{children}</Pressable>;
}

export const Band = () => <View style={s.band}/>;

export function SubHeader({ title, note, close, back = goBack, right }:
  { title: string; note?: string; close?: boolean; back?: () => void; right?: ReactNode }) {
  return <View style={s.header}>
    <IconButton label={close ? 'Затвори' : 'Назад'} onPress={back}>{close ? <X color={c.ink} size={22}/> : <ArrowLeft color={c.ink} size={22}/>}</IconButton>
    <View style={{ flex: 1 }}>
      <Text accessibilityRole="header" style={text.sub} numberOfLines={2}>{title}</Text>
      {!!note && <Text style={text.caption}>{note}</Text>}
    </View>
    {right}
  </View>;
}

// A pushed screen: white page, back arrow and title, content no wider than a phone column.
export function Page({ children, ...header }: { children: ReactNode } & Parameters<typeof SubHeader>[0]) {
  return <SafeAreaView style={s.safe}>
    <View style={s.column}><SubHeader {...header}/><View style={s.rule}/>{children}</View>
  </SafeAreaView>;
}

export function Empty({ title, body, action, onPress }: { title: string; body?: string; action?: string; onPress?: () => void }) {
  return <View style={s.empty}>
    <Crate/>
    <Text accessibilityRole="header" style={[text.sub, s.center]}>{title}</Text>
    {!!body && <Text style={[text.body, s.center, { color: c.muted }]}>{body}</Text>}
    {!!action && onPress && <Button label={action} onPress={onPress} style={s.emptyButton}/>}
  </View>;
}

export function Stepper({ name, value, less, more, atMinimum }:
  { name: string; value: string; less: () => void; more: () => void; atMinimum?: boolean }) {
  return <View style={s.stepper}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Намали ${name}`} accessibilityState={{ disabled: !!atMinimum }} disabled={atMinimum}
      style={s.icon} onPress={less}><Minus size={20} color={atMinimum ? c.border : c.green}/></Pressable>
    <Text accessibilityLiveRegion="polite" style={[text.strong, s.center, { flexShrink: 1, minWidth: 40 }]}>{value}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Увеличи ${name}`} style={s.icon} onPress={more}><Plus size={20} color={c.green}/></Pressable>
  </View>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.cream },
  column: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  rule: { height: 1, backgroundColor: c.border },
  band: { height: 8, backgroundColor: c.sage },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingLeft: 4, paddingRight: 4, paddingVertical: 4 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 52, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: c.green },
  orange: { backgroundColor: c.orange },
  plain: { borderWidth: 1, borderColor: c.green },
  danger: { paddingHorizontal: 8 },
  center: { textAlign: 'center' },
  empty: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 40, paddingVertical: 32 },
  emptyButton: { alignSelf: 'stretch', marginTop: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50, minWidth: 142, borderWidth: 1, borderColor: c.green, borderRadius: 8 },
});
