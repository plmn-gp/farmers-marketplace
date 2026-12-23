// Form checks and Bulgarian messages for signing in. Pure functions, so they are easy to test.

export type AuthMode = 'signin' | 'signup' | 'verify' | 'reset' | 'newPassword';
export const MIN_PASSWORD = 8;
// 6-digit codes need custom email templates, which need custom SMTP on Supabase's Free plan.
// Until then Supabase sends its default emails with a confirmation link, and password reset is hidden.
export const EMAIL_CODES = process.env.EXPO_PUBLIC_EMAIL_CODES === 'true';

export function validEmail(email: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}

export type AuthForm = { email: string; password: string; name: string; code: string };

// Returns the first problem with the fields this step needs, or null when the form can be sent.
export function formProblem(mode: AuthMode, f: AuthForm): string | null {
  if (mode !== 'newPassword' && !validEmail(f.email)) return 'Въведи валиден имейл адрес.';
  if (mode === 'signup' && f.name.trim().length < 2) return 'Въведи името си.';
  if ((mode === 'verify' || mode === 'newPassword') && !/^\d{6}$/.test(f.code.trim())) return 'Въведи 6-цифрения код от имейла.';
  if (mode === 'signin' && !f.password) return 'Въведи паролата си.';
  if ((mode === 'signup' || mode === 'newPassword') && f.password.length < MIN_PASSWORD)
    return `Паролата трябва да е поне ${MIN_PASSWORD} знака.`;
  return null;
}

// Supabase Auth error codes → short, actionable Bulgarian text.
const messages: Record<string, string> = {
  invalid_credentials: 'Грешен имейл или парола.',
  email_not_confirmed: 'Имейлът още не е потвърден. Въведи кода, който ти изпратихме.',
  user_already_exists: 'Вече има профил с този имейл. Влез или смени паролата.',
  email_exists: 'Вече има профил с този имейл. Влез или смени паролата.',
  weak_password: `Паролата е твърде слаба. Използвай поне ${MIN_PASSWORD} знака.`,
  otp_expired: 'Кодът е изтекъл или е грешен. Поискай нов.',
  over_email_send_rate_limit: 'Изпратихме твърде много имейли. Опитай пак след малко.',
  over_request_rate_limit: 'Твърде много опити. Изчакай малко и опитай пак.',
  same_password: 'Новата парола трябва да е различна от старата.',
  signup_disabled: 'Регистрацията временно е спряна.',
};

export function authMessage(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return '';
  if (error.code && messages[error.code]) return messages[error.code];
  if (/network|fetch/i.test(error.message ?? '')) return 'Няма връзка. Провери интернета и опитай пак.';
  return 'Нещо се обърка. Опитай пак.';
}
