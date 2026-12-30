// Checks a farm's saved address with Google Address Validation and stores found / not_found / unclear on the farm.
// Called by the app after a farm member saves the address, and by the team to retry. The Google key is the server
// secret GOOGLE_ADDRESS_KEY; it never reaches the app. The result never approves or rejects a farm.
// The rules are in handler.ts.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { checkFarmAddress, type Answer } from './handler.ts';
import type { Verdict } from './verdict.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const reply = ({ status, body }: Answer) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Only the columns this function reads. Its client has no generated types, so the rows are described here.
type FarmRow = { address_check: string | null; place: { name: string } | null; private: { exact_address: string | null } | null };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const key = Deno.env.get('GOOGLE_ADDRESS_KEY');
  if (!key) return reply({ status: 503, body: { error: 'address check not configured' } });
  const body: unknown = await req.json().catch(() => null);

  // Who is asking: a member of the farm or the team, checked with their own token.
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  return reply(await checkFarmAddress(body, {
    async mayReadAddress(farmId) {
      const { data } = await asCaller.from('farm_private').select('farm_id').eq('farm_id', farmId).maybeSingle();
      return data !== null;
    },
    async isTeam() {
      const { data } = await asCaller.rpc('is_team_member');
      return data === true;
    },
    async loadFarm(farmId) {
      const { data } = await admin.from('farms')
        .select('address_check, place:settlements(name), private:farm_private(exact_address)').eq('id', farmId)
        .maybeSingle().overrideTypes<FarmRow, { merge: false }>();
      return data && { address: data.private?.exact_address ?? null, settlement: data.place?.name ?? null, address_check: data.address_check };
    },
    async askGoogle(address, settlement) {
      const answer = await fetch(`https://addressvalidation.googleapis.com/v1:validateAddress?key=${key}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: { regionCode: 'BG', locality: settlement ?? undefined, addressLines: [address] } }),
      }).catch(() => null);
      if (!answer?.ok) return null;
      const found = await answer.json().catch(() => null) as { result?: { verdict?: Verdict } } | null;
      return found && { verdict: found.result?.verdict };
    },
    async save(farmId, result) {
      const { error } = await admin.from('farms')
        .update({ address_check: result, address_checked_at: new Date().toISOString() }).eq('id', farmId);
      return !error;
    },
  }));
});
