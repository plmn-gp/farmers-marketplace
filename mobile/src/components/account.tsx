// The sign-in dialog (email + password, confirmation and reset by code).
import { useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable } from './touch';
import { Button, Empty } from './ui';
import { X } from './icons';
import { authMessage, EMAIL_CODES, formProblem, MIN_PASSWORD, type AuthForm, type AuthMode } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { color as c, font, text } from '../theme';

// Screens that need a profile show this to guests.
export function SignIn({ title, body }: { title: string; body: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <Empty title={title} body={body} action="Вход или регистрация" onPress={() => setOpen(true)}/>
    {open && <AuthDialog close={() => setOpen(false)}/>}
  </>;
}

const titles: Record<AuthMode, string> = {
  signin: 'Вход', signup: 'Нов профил', verify: 'Потвърди имейла', reset: 'Забравена парола', newPassword: 'Нова парола',
};
const actions: Record<AuthMode, string> = {
  signin: 'Влез', signup: 'Създай профил', verify: 'Потвърди', reset: 'Изпрати код', newPassword: 'Запази паролата',
};

// Where the confirmation link in the email lands: back in the app on phones, this site on the web.
const confirmRedirect = () => (Platform.OS === 'web' ? globalThis.location?.origin : 'farmersmarketplace://');

export function AuthDialog({ close }: { close: () => void }) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [form, setForm] = useState<AuthForm>({ email: '', password: '', name: '', code: '' });
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof AuthForm) => (value: string) => { setForm(f => ({ ...f, [key]: value })); setError(''); };
  const go = (next: AuthMode, message = '') => { setMode(next); setError(''); setNote(message); setForm(f => ({ ...f, code: '', password: '' })); };
  const email = form.email.trim();

  async function submit() {
    const problem = formProblem(mode, form);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    const auth = supabase!.auth;
    let failed = null;
    if (mode === 'signin') {
      ({ error: failed } = await auth.signInWithPassword({ email, password: form.password }));
      if (failed?.code === 'email_not_confirmed') {
        await auth.resend({ type: 'signup', email });
        setBusy(false);
        if (EMAIL_CODES) go('verify', `Изпратихме нов код на ${email}.`);
        else { setNote(`Имейлът още не е потвърден. Изпратихме ново писмо на ${email}: натисни линка в него и влез отново.`); }
        return;
      }
      if (!failed) close();
    } else if (mode === 'signup') {
      const { data, error: e } = await auth.signUp({ email, password: form.password, options: { data: { full_name: form.name.trim() }, emailRedirectTo: confirmRedirect() } });
      failed = e;
      if (!e) { if (data.session) close(); else { setBusy(false); go(EMAIL_CODES ? 'verify' : 'signin', EMAIL_CODES ? `Изпратихме 6-цифрен код на ${email}.` : `Изпратихме писмо на ${email}. Натисни линка в него, за да потвърдиш имейла, и после влез тук.`); return; } }
    } else if (mode === 'verify') {
      ({ error: failed } = await auth.verifyOtp({ email, token: form.code.trim(), type: 'email' }));
      if (!failed) close();
    } else if (mode === 'reset') {
      ({ error: failed } = await auth.resetPasswordForEmail(email));
      if (!failed) { setBusy(false); go('newPassword', `Ако има профил с ${email}, изпратихме код за смяна на паролата.`); return; }
    } else {
      ({ error: failed } = await auth.verifyOtp({ email, token: form.code.trim(), type: 'recovery' }));
      if (!failed) ({ error: failed } = await auth.updateUser({ password: form.password }));
      if (!failed) close();
    }
    setBusy(false);
    if (failed) setError(authMessage(failed));
  }

  const field = (label: string, key: keyof AuthForm, props: Partial<React.ComponentProps<typeof TextInput>> = {}) =>
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput value={form[key]} onChangeText={set(key)} style={s.input} placeholderTextColor={c.muted}
        autoCapitalize="none" autoCorrect={false} accessibilityLabel={label} editable={!busy} onSubmitEditing={submit} {...props}/>
    </View>;

  return <Modal transparent animationType="fade" onRequestClose={close}>
    <SafeAreaView style={s.overlay}>
      <View style={s.dialog}>
        <View style={s.header}>
          <Text style={text.sub}>{titles[mode]}</Text>
          <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Затвори" onPress={close}><X color={c.ink}/></Pressable>
        </View>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {!!note && <Text style={s.note}>{note}</Text>}
          {mode === 'signup' && field('Име', 'name', { autoCapitalize: 'words', autoComplete: 'name', textContentType: 'name' })}
          {mode !== 'newPassword' && mode !== 'verify' && field('Имейл', 'email', { keyboardType: 'email-address', autoComplete: 'email', textContentType: 'emailAddress' })}
          {(mode === 'verify' || mode === 'newPassword') && field('Код от имейла', 'code', { keyboardType: 'number-pad', maxLength: 6, autoComplete: 'one-time-code', textContentType: 'oneTimeCode' })}
          {(mode === 'signin' || mode === 'signup' || mode === 'newPassword') && field(mode === 'newPassword' ? 'Нова парола' : 'Парола', 'password', {
            secureTextEntry: true,
            autoComplete: mode === 'signin' ? 'current-password' : 'new-password',
            textContentType: mode === 'signin' ? 'password' : 'newPassword',
            placeholder: mode === 'signin' ? '' : `Поне ${MIN_PASSWORD} знака`,
          })}
          {!!error && <Text style={text.error} accessibilityLiveRegion="polite">{error}</Text>}
          <Button label={actions[mode]} busy={busy} onPress={submit}/>
          {mode === 'signin' && <>
            {EMAIL_CODES && <Pressable accessibilityRole="button" style={s.row} onPress={() => go('reset')}><Text style={text.link}>Забравена парола</Text></Pressable>}
            <Pressable accessibilityRole="button" style={s.row} onPress={() => go('signup')}><Text style={text.link}>Нямаш профил? Създай нов</Text></Pressable>
          </>}
          {mode === 'verify' && <Pressable accessibilityRole="button" style={s.row} disabled={busy}
            onPress={async () => { const { error: e } = await supabase!.auth.resend({ type: 'signup', email }); setNote(e ? '' : `Изпратихме нов код на ${email}.`); setError(authMessage(e)); }}>
            <Text style={text.link}>Изпрати кода отново</Text>
          </Pressable>}
          {mode !== 'signin' && <Pressable accessibilityRole="button" style={s.row} onPress={() => go('signin')}><Text style={text.link}>Обратно към вход</Text></Pressable>}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  row: { minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderColor: c.border },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,40,30,0.38)', padding: 12 },
  dialog: { width: '100%', maxWidth: 440, maxHeight: '92%', borderRadius: 16, backgroundColor: c.cream },
  header: { paddingHorizontal: 16, minHeight: 56, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  icon: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  content: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  field: { gap: 4 },
  label: { fontSize: 15, fontFamily: font.medium, color: c.ink },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink },
  note: { fontSize: 15, lineHeight: 21, color: c.ink, fontFamily: font.regular, backgroundColor: c.sage, padding: 10, borderRadius: 8 },
});
