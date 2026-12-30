// What the team checks: farms waiting for approval and reports. Empty for everyone else.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { useSession } from './use-session';

export type Waiting = { id: string; name: string; settlement: string; region_code: string; address_check: string | null; approved_at: string | null;
  private: { exact_address: string | null; phone: string | null } | null };

export type Report = { id: string; target_type: string; target_id: string; reason: string; created_at: string };

export function useTeam() {
  const { session } = useSession();
  // Remembers whose answer it is, so another account never sees the team row.
  const [state, setState] = useState<{ userId: string; team: boolean; farms: Waiting[]; reports: Report[] } | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const userId = session?.user.id;
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    (async () => {
      const { data: isTeam } = await supabase!.rpc('is_team_member');
      if (cancelled) return;
      if (!isTeam) { setState({ userId, team: false, farms: [], reports: [] }); return; }
      const { data } = await supabase!.from('farms')
        .select('id,name,settlement,region_code,address_check,approved_at,private:farm_private(exact_address,phone)')
        .or('approved_at.is.null,review_requested_at.not.is.null').order('created_at');
      const { data: filed } = await supabase!.from('reports').select('id,target_type,target_id,reason,created_at')
        .order('created_at', { ascending: false }).limit(50);
      if (!cancelled) setState({ userId, team: true, farms: (data ?? []) as unknown as Waiting[], reports: (filed ?? []) as Report[] });
    })();
    return () => { cancelled = true; };
  }, [userId, version]);
  const own = state && state.userId === userId ? state : null;
  return { ready: !!own, team: own?.team ?? false, farms: own?.farms ?? [], reports: own?.reports ?? [], reload };
}
