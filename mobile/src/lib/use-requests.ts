// Loading and live updates for requests and their chat. Screens stay free of Supabase details.
import { useCallback, useEffect, useId, useState } from 'react';
import type { Fulfilment, RequestStatus } from './requests';
import { supabase } from './supabase';

export type RequestRow = {
  id: string; listing_id: string; farm_id: string; buyer_id: string;
  fulfilment: Fulfilment; preferred_time: string | null; proposed_time: string | null; note: string | null; cancel_reason: string | null;
  status: RequestStatus; created_at: string; updated_at: string;
  items: RequestItem[];
  farm: { name: string; settlement: string } | null;
  buyer: { display_name: string | null } | null;
};
export type RequestItem = {
  id: string; listing_id: string | null; title: string; unit: string; price_cents: number; quantity: number;
  proposed_quantity: number | null; proposed_price_cents: number | null; sort: number;
};
export type MessageRow = { id: number; request_id: string; sender_id: string; body: string; created_at: string };

const requestColumns = 'id,listing_id,farm_id,buyer_id,fulfilment,preferred_time,proposed_time,note,cancel_reason,status,created_at,updated_at,'
  + 'items:request_items(id,listing_id,title,unit,price_cents,quantity,proposed_quantity,proposed_price_cents,sort),farm:farms(name,settlement)';

// Every request the person can see: ones they sent and ones for farms they belong to.
// Row-level security already limits the rows; the screen splits them into Купувам and Продавам.
export function useRequests(userId: string | undefined) {
  const [state, setState] = useState<{ userId: string; rows: RequestRow[]; error: string } | null>(null);
  const [version, setVersion] = useState(0);
  // The list and an open request both listen; a shared channel name would make the second one fail.
  const instance = useId();
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!supabase || !userId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase!.from('requests').select(requestColumns).order('updated_at', { ascending: false });
      const rows = (data ?? []) as unknown as RequestRow[];
      // buyer_id points at auth.users, so buyer names come from profiles (readable by the farm) in a second query.
      const ids = [...new Set(rows.map((r) => r.buyer_id))];
      const { data: people } = ids.length ? await supabase!.from('profiles').select('id,display_name').in('id', ids) : { data: [] };
      const names = new Map((people ?? []).map((p: { id: string; display_name: string | null }) => [p.id, p.display_name]));
      for (const r of rows) {
        r.buyer = { display_name: names.get(r.buyer_id) || null };
        r.items = [...(r.items ?? [])].map((i) => ({ ...i, quantity: Number(i.quantity),
          proposed_quantity: i.proposed_quantity === null ? null : Number(i.proposed_quantity) })).sort((a, b) => a.sort - b.sort);
      }
      if (!cancelled) setState({ userId, rows, error: error?.message ?? '' });
    })();
    // Status changes and new requests arrive live; RLS decides which ones this user receives.
    const channel = supabase.channel(`requests-${userId}-${instance}-${version}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => reload())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'request_items' }, () => reload())
      .subscribe();
    return () => { cancelled = true; supabase!.removeChannel(channel); };
  }, [userId, version, reload, instance]);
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

// A seller cancelling an accepted request passes the reason the buyer will see.
export async function setStatus(requestId: string, status: RequestStatus, cancelReason?: string) {
  return supabase!.from('requests').update(cancelReason ? { status, cancel_reason: cancelReason.trim() } : { status }).eq('id', requestId);
}

// Sends one request per farm; prices, names and the farm are filled in by the database.
export async function sendRequest(input: {
  items: { listingId: string; quantity: number }[]; fulfilment: Fulfilment; time: string; note: string;
}) {
  return supabase!.rpc('send_request', {
    items: input.items.map((i) => ({ listing_id: i.listingId, quantity: i.quantity })),
    fulfilment: input.fulfilment, preferred_time: input.time, note: input.note,
  });
}

// The seller's proposal: new quantities (0 removes a product), prices and time, then the request waits on the buyer.
export async function proposeChange(requestId: string,
  lines: { itemId: string; quantity: number | null; priceCents: number | null }[], time: string | null) {
  for (const l of lines) {
    const { error } = await supabase!.from('request_items')
      .update({ proposed_quantity: l.quantity, proposed_price_cents: l.priceCents }).eq('id', l.itemId);
    if (error) return { error };
  }
  return supabase!.from('requests').update({ status: 'changed', proposed_time: time }).eq('id', requestId);
}


// "Изпрати адреса ми" / "Изпрати телефона ми": posts the farm's saved address or phone into this chat.
export async function shareContact(requestId: string, what: 'address' | 'phone') {
  return supabase!.rpc('share_farm_contact', { rid: requestId, what });
}

export async function report(targetType: 'request' | 'farm' | 'listing' | 'message' | 'profile', targetId: string, reporterId: string, reason: string) {
  return supabase!.from('reports').insert({ target_type: targetType, target_id: targetId, reporter_id: reporterId, reason: reason.trim() });
}

// Blocks the other side of this request: no new requests or chat messages between them.
export async function blockParty(requestId: string) {
  return supabase!.rpc('block_request_party', { rid: requestId });
}
