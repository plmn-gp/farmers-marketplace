// Checks a farm's saved address with Google Address Validation and stores found / not_found / unclear on the farm.
// Called by the app after a farm member saves the address, and by the team to retry. The Google key is the server
// secret GOOGLE_ADDRESS_KEY; it never reaches the app. The result never approves or rejects a farm.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { addressCheck } from './verdict.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const key = Deno.env.get('GOOGLE_ADDRESS_KEY');
  if (!key) return reply(503, { error: 'address check not configured' });
  const { farm_id: farmId } = await req.json().catch(() => ({}));
  if (typeof farmId !== 'string') return reply(400, { error: 'farm_id required' });

  // Who is asking: a member of the farm or the team, checked with their own token.
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: allowed } = await asCaller.from('farm_private').select('farm_id').eq('farm_id', farmId).maybeSingle();
  if (!allowed) return reply(403, { error: 'not allowed' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: farm } = await admin.from('farms')
    .select('address_check, place:settlements(name), private:farm_private(exact_address)').eq('id', farmId).single();
  const address = (farm?.private as { exact_address: string | null } | null)?.exact_address;
  if (!address) return reply(400, { error: 'no address saved' });
  // Each Google call is paid. A saved result is cleared whenever the address changes, so a member gets the stored
  // result back; only the team asks Google again for an unchanged address.
  if (farm!.address_check) {
    const { data: team } = await asCaller.rpc('is_team_member');
    if (!team) return reply(200, { address_check: farm!.address_check });
  }

  const google = await fetch(`https://addressvalidation.googleapis.com/v1:validateAddress?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: { regionCode: 'BG', locality: (farm!.place as { name: string } | null)?.name, addressLines: [address] } }),
  }).catch(() => null);
  // If Google is unavailable the farm stays unchecked; creation and approval are not blocked, and the team can retry.
  if (!google?.ok) return reply(502, { error: 'Google did not answer' });
  const result = addressCheck((await google.json()).result?.verdict);
  await admin.from('farms').update({ address_check: result, address_checked_at: new Date().toISOString() }).eq('id', farmId);
  return reply(200, { address_check: result });
});
