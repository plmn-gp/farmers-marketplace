// The farms a signed-in person belongs to, with their approval state.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export type MyFarm = { id: string; name: string; settlement: string; role: 'owner' | 'member'; approved_at: string | null;
  hidden_at: string | null; review_requested_at: string | null;
  // sales is only the starting choice for a new listing: each listing says how it is sold.
  sales: 'retail' | 'wholesale' | 'both'; offers_delivery: boolean };

export function useMyFarms(userId: string | undefined) {
  const [result, setResult] = useState<{ userId: string; farms: MyFarm[] } | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    supabase.from('farm_members').select('role,farm:farms(id,name,settlement,approved_at,hidden_at,review_requested_at,sales,offers_delivery)').eq('user_id', userId).then(({ data }) => {
      if (cancelled) return;
      setResult({ userId, farms: (data ?? []).flatMap((m: any) => (m.farm ? [{ ...m.farm, role: m.role }] : [])) });
    });
    return () => { cancelled = true; };
  }, [userId, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  // Results for a previous account never show for the next one.
  return { farms: result && result.userId === userId ? result.farms : null, reload };
}

// What the seller must know about a farm buyers cannot see, or that is being checked again.
export function farmNote(farm: MyFarm): string | null {
  if (farm.hidden_at) return 'Екипът скри фермата. Тя и обявите ѝ не се виждат от купувачите. Пиши ни, ако мислиш, че е грешка.';
  if (!farm.approved_at) return 'Фермата чака проверка от екипа. Дотогава тя и обявите ѝ не се виждат от купувачите. Можеш да добавяш обяви междувременно.';
  if (farm.review_requested_at) return 'Смени адреса или телефона, затова екипът ще провери фермата отново. Междувременно тя остава видима.';
  return null;
}
