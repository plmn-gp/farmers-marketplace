// Account row for the Профил tab and the sign-in dialog (email + password, confirmation and reset by code).
import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable } from './touch';
import { UserRound, X } from './icons';
import { authMessage, EMAIL_CODES, formProblem, MIN_PASSWORD, type AuthForm, type AuthMode } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { sessionPersistenceAvailable } from '../lib/session-storage';
import { useSession } from '../lib/use-session';
import { color as c, font } from '../theme';

export function AccountPanel() {
  const { session, ready, available, error: sessionError, retry } = useSession();
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!available) return <View style={s.list}>
    <Text style={s.name}>Разглеждаш като гост</Text>
    <Text style={s.body}>Можеш да разглеждаш ферми и продукти и да запазваш любими за тази сесия.</Text>
    <Text style={s.muted}>Входът и регистрацията ще бъдат достъпни, когато услугата за профили е свързана.</Text>
  </View>;
  if (!ready) return <View style={s.panel}><ActivityIndicator color={c.green}/><Text style={s.body}>Зареждане на профила…</Text></View>;
  if (sessionError) return <View style={s.list}><Text accessibilityRole="alert" style={s.error}>Не успяхме да заредим профила. Провери връзката и опитай отново.</Text>
    <Pressable accessibilityRole="button" style={s.primary} onPress={retry}><Text style={s.primaryText}>Опитай отново</Text></Pressable></View>;
  const user = session?.user;

  async function signOut() {
    setBusy(true);
    await supabase!.auth.signOut();
    setBusy(false);
  }
  async function deleteAccount() {
    setBusy(true); setError('');
    // The server deletes the uploaded photos first, then the account. If it fails, it can be tried again.
    const result = await supabase!.functions.invoke<{ deleted: true }>('delete-account');
    if (!result.data?.deleted) { setError('Профилът не беше изтрит. Провери интернета и опитай пак.'); setBusy(false); return; }
    await supabase!.auth.signOut({ scope: 'local' });
    setBusy(false); setConfirmDelete(false);
  }

  if (!user) return <>
    <View style={s.panel}>
      <UserRound color={c.green} size={24}/>
      <View style={{ flex: 1 }}>
        <Text style={s.name}>Влез в профила си</Text>
        <Text style={s.muted}>За любими, заявки и продажба на продукция.</Text>
        {!sessionPersistenceAvailable&&<Text style={s.muted}>В тази версия входът се запазва само докато приложението е отворено.</Text>}
      </View>
    </View>
    <Pressable accessibilityRole="button" style={s.primary} onPress={() => setOpen(true)}>
      <Text style={s.primaryText}>Вход или регистрация</Text>
    </Pressable>
    {open && <AuthDialog close={() => setOpen(false)}/>}
  </>;

  const name = (user.user_metadata?.full_name as string | undefined) || user.email;
  return <View style={s.list}>
    <View style={s.panel}>
      <UserRound color={c.green} size={24}/>
      <View style={{ flex: 1 }}>
        <Text style={s.name} numberOfLines={1}>{name}</Text>
        <Text style={s.muted} numberOfLines={1}>{user.email}</Text>
        {!sessionPersistenceAvailable&&<Text style={s.muted}>В тази версия входът се запазва само докато приложението е отворено.</Text>}
      </View>
    </View>
    <Pressable accessibilityRole="button" style={s.row} disabled={busy} onPress={signOut}>
      <Text style={s.link}>Изход</Text>
    </Pressable>
    {!confirmDelete
      ? <Pressable accessibilityRole="button" style={s.row} onPress={() => setConfirmDelete(true)}>
          <Text style={s.danger}>Изтрий профила</Text>
        </Pressable>
      : <View style={s.confirm}>
          <Text style={s.body}>Профилът, заявките и фермите, на които си единствен собственик, ще бъдат изтрити завинаги, заедно със снимките.</Text>
          {!!error && <Text style={s.error}>{error}</Text>}
          <View style={s.buttons}>
            <Pressable accessibilityRole="button" style={s.secondary} onPress={() => setConfirmDelete(false)}><Text style={s.link}>Откажи</Text></Pressable>
            <Pressable accessibilityRole="button" style={[s.secondary, s.dangerButton]} disabled={busy} onPress={deleteAccount}>
              <Text style={s.dangerText}>Изтрий завинаги</Text>
            </Pressable>
          </View>
        </View>}
  </View>;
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
          <Text style={s.heading}>{titles[mode]}</Text>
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
          {!!error && <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text>}
          <Pressable accessibilityRole="button" style={[s.primary, busy && { opacity: 0.7 }]} disabled={busy} onPress={submit}>
            {busy ? <ActivityIndicator color={c.white}/> : <Text style={s.primaryText}>{actions[mode]}</Text>}
          </Pressable>
          {mode === 'signin' && <>
            {EMAIL_CODES && <Pressable accessibilityRole="button" style={s.row} onPress={() => go('reset')}><Text style={s.link}>Забравена парола</Text></Pressable>}
            <Pressable accessibilityRole="button" style={s.row} onPress={() => go('signup')}><Text style={s.link}>Нямаш профил? Създай нов</Text></Pressable>
          </>}
          {mode === 'verify' && <Pressable accessibilityRole="button" style={s.row} disabled={busy}
            onPress={async () => { const { error: e } = await supabase!.auth.resend({ type: 'signup', email }); setNote(e ? '' : `Изпратихме нов код на ${email}.`); setError(authMessage(e)); }}>
            <Text style={s.link}>Изпрати кода отново</Text>
          </Pressable>}
          {mode !== 'signin' && <Pressable accessibilityRole="button" style={s.row} onPress={() => go('signin')}><Text style={s.link}>Обратно към вход</Text></Pressable>}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

const s = StyleSheet.create({
  list: { gap: 0 },
  panel: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  name: { fontFamily: font.title, fontSize: 18, color: c.ink },
  muted: { fontSize: 15, fontFamily: font.regular, color: c.muted },
  body: { fontSize: 16, lineHeight: 23, color: c.ink, fontFamily: font.regular },
  link: { fontSize: 16, color: c.green, fontFamily: font.bold },
  row: { minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderColor: c.border },
  danger: { fontSize: 16, color: '#A33A2B', fontFamily: font.bold },
  confirm: { gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: c.border },
  buttons: { flexDirection: 'row', gap: 10 },
  secondary: { flex: 1, minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white },
  dangerButton: { backgroundColor: '#A33A2B', borderColor: '#A33A2B' },
  dangerText: { fontSize: 16, color: c.white, fontFamily: font.bold },
  primary: { minHeight: 52, borderRadius: 8, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center', marginVertical: 6 },
  primaryText: { fontSize: 16, color: c.white, fontFamily: font.bold },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,40,30,0.38)', padding: 12 },
  dialog: { width: '100%', maxWidth: 440, maxHeight: '92%', borderRadius: 16, backgroundColor: c.cream },
  header: { paddingHorizontal: 16, minHeight: 56, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 24, fontFamily: font.title, color: c.ink },
  icon: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  content: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  field: { gap: 4 },
  label: { fontSize: 15, fontFamily: font.medium, color: c.ink },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: 8, backgroundColor: c.white, paddingHorizontal: 12, fontSize: 16, fontFamily: font.regular, color: c.ink },
  error: { fontSize: 15, color: '#A33A2B', fontFamily: font.medium },
  note: { fontSize: 15, lineHeight: 21, color: c.ink, fontFamily: font.regular, backgroundColor: c.sage, padding: 10, borderRadius: 8 },
});
