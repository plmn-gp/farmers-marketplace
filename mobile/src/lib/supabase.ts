// The app's connection to the Supabase backend (see docs/ARCHITECTURE.md).
// Values come from mobile/.env.local. The publishable key is public by design: Row Level Security
// in supabase/migrations decides what each visitor may read or change. Never put a secret key here.
import { sessionPersistenceAvailable } from './session-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Null until mobile/.env.local is filled in, so the app keeps running on the local fixtures.
export const supabase = url && key
  ? createClient(url, key, {
      auth: { storage: sessionPersistenceAvailable ? globalThis.localStorage : undefined, autoRefreshToken: true, persistSession: sessionPersistenceAvailable, detectSessionInUrl: false },
    })
  : null;
