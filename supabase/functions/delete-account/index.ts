// Deletes the caller's uploaded photos and then their account. Called by the app from "Изтрий профила".
// A farm with another owner stays, with its photos. The rules are in handler.ts.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { deleteAccount, PAGE, type Answer } from './handler.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const reply = ({ status, body }: Answer) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ status: 405, body: { error: 'POST only' } });

  // Who is asking and what is theirs always comes from their own token, never from the request body.
  const authorization = req.headers.get('Authorization') ?? '';
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authorization } } });
  const files = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!).storage;

  return reply(await deleteAccount({
    async callerId() {
      const { data } = await asCaller.auth.getUser(authorization.replace(/^Bearer /i, ''));
      return data.user?.id ?? null;
    },
    async farmsDeletedWithCaller() {
      const { data } = await asCaller.rpc('farms_deleted_with_me');
      const farms: unknown = data;
      return Array.isArray(farms) && farms.every((id) => typeof id === 'string') ? farms : null;
    },
    async list(bucket, folder, offset) {
      const { data } = await files.from(bucket).list(folder, { limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } });
      // Storage gives folders no id.
      return data && data.map((entry) => ({ name: entry.name, folder: (entry.id as string | null) === null }));
    },
    async remove(bucket, paths) {
      const { error } = await files.from(bucket).remove(paths);
      return !error;
    },
    async deleteAccount() {
      const { error } = await asCaller.rpc('delete_my_account');
      return !error;
    },
  }));
});
