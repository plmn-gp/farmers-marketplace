// Loading and live updates for requests and their chat. Screens stay free of Supabase details.
import { useCallback, useEffect, useState } from 'react';
import type { Fulfilment, RequestStatus } from './requests';
import { supabase } from './supabase';

export type RequestRow = {
  id: string; listing_id: string; farm_id: string; buyer_id: string;
  quantity: number; fulfilment: Fulfilment; preferred_time: string | null; note: string | null;
  status: RequestStatus; created_at: string; updated_at: string;
  listing: { title: string; unit: string; price_cents: number } | null;
  farm: { name: string; settlement: string } | null;
  buyer: { full_name: string | null } | null;
};
export type MessageRow = { id: number; request_id: string; sender_id: string; body: string; created_at: string };
export type Contact = { exact_address: string | null; lng: number | null; lat: number | null; phone: string | null };

const requestColumns = 'id,listing_id,farm_id,buyer_id,quantity,fulfilment,preferred_time,note,status,created_at,updated_at,'
  + 'listing:listings(title,unit,price_cents),farm:farms(name,settlement)';

// Every request the person can see: ones they sent and ones for farms they belong to.
// Row-level security already limits the rows; the screen splits them into Купувам and Продавам.
export function useRequests(userId: string | undefined) {
  const [state, setState] = useState<{ userId: string; rows: RequestRow[]; error: string } | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase!.from('requests').select(requestColumns).order('updated_at', { ascending: false });
      const rows = (data ?? []) as unknown as RequestRow[];
      // buyer_id points at auth.users, so buyer names come from the public profiles in a second query.
      const ids = [...new Set(rows.map((r) => r.buyer_id))];
      const { data: people } = ids.length ? await supabase!.from('profiles').select('id,full_name').in('id', ids) : { data: [] };
      const names = new Map((people ?? []).map((p: { id: string; full_name: string | null }) => [p.id, p.full_name]));
      for (const r of rows) r.buyer = { full_name: names.get(r.buyer_id) ?? null };
      if (!cancelled) setState({ userId, rows, error: error?.message ?? '' });
    })();
    // Status changes and new requests arrive live; RLS decides which ones this user receives.
    const channel = supabase.channel(`requests-${userId}-${version}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => reload())
      .subscribe();
    return () => { cancelled = true; supabase!.removeChannel(channel); };
  }, [userId, version, reload]);
  const current = state && state.userId === userId ? state : null;
  return { rows: current?.rows ?? null, error: current?.error ?? '', reload };
}

export function useMessages(requestId: string) {
  const [messages, setMessages] = useState<MessageRow[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.from('request_messages').select('id,request_id,sender_id,body,created_at')
      .eq('request_id', requestId).order('created_at').then(({ data }) => {
        if (!cancelled) setMessages((data ?? []) as MessageRow[]);
      });
    const channel = supabase.channel(`messages-${requestId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'request_messages', filter: `request_id=eq.${requestId}` },
        ({ new: row }) => setMessages((all) => (all?.some((m) => m.id === (row as MessageRow).id) ? all : [...(all ?? []), row as MessageRow])))
      .subscribe();
    return () => { cancelled = true; supabase!.removeChannel(channel); };
  }, [requestId]);
  const add = useCallback((row: MessageRow) =>
    setMessages((all) => (all?.some((m) => m.id === row.id) ? all : [...(all ?? []), row])), []);
  return { messages, add };
}

export async function sendMessage(requestId: string, senderId: string, body: string) {
  return supabase!.from('request_messages').insert({ request_id: requestId, sender_id: senderId, body: body.trim() })
    .select('id,request_id,sender_id,body,created_at').single<MessageRow>();
}

export async function setStatus(requestId: string, status: RequestStatus) {
  return supabase!.from('requests').update({ status }).eq('id', requestId);
}

export async function sendRequest(input: {
  listingId: string; buyerId: string; quantity: number; fulfilment: Fulfilment; time: string; note: string;
}) {
  // farm_id and status are set by the database trigger from the listing.
  return supabase!.from('requests').insert({
    listing_id: input.listingId, buyer_id: input.buyerId,
    quantity: input.quantity, fulfilment: input.fulfilment,
    preferred_time: input.time.trim() || null, note: input.note.trim() || null,
  }).select('id').single();
}

// The exact address and phone come back only after the seller accepts (or for the farm's own members).
export async function farmContact(farmId: string): Promise<Contact | null> {
  const { data } = await supabase!.rpc('farm_contact', { fid: farmId });
  return (data as Contact[] | null)?.[0] ?? null;
}
