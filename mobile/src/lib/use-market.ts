// Bundled examples are available only when Supabase is not configured.
import { useEffect, useState } from 'react';
import { farmers as fixtureFarmers } from '../data/farmers';
import { listings } from './catalogue';
import { offersFor, toMarket, type FarmRow, type ListingRow } from './market';
import type { Farmer } from '../data/farmers';
import type { Mode } from './catalogue';
import { supabase } from './supabase';

export type MarketSource = 'fixtures' | 'loading' | 'live' | 'offline';

// What screens need: the producers, and their offers for a sales mode (optionally for some sellers only).
export type MarketData = { farmers: Farmer[]; offersFor: (mode: Mode, sellers?: Farmer[]) => ReturnType<typeof listings> };

const fixtures: MarketData = {
  farmers: fixtureFarmers,
  offersFor: (mode, sellers) => listings(sellers ?? fixtureFarmers, mode),
};

const emptyMarket: MarketData = { farmers: [], offersFor: () => [] };

export async function fetchMarket(): Promise<MarketData> {
  if (!supabase) throw new Error('Supabase is not configured');
  const [farms, offers] = await Promise.all([
    supabase.from('farms').select('id,name,description,settlement,region_code,sales,public_point,offers_pickup,offers_delivery,market_note'),
    // Row Level Security already limits guests to public listings (not paused, confirmed in 30 days).
    supabase.from('listings')
      .select('id,farm_id,title,price_cents,unit,min_quantity,wholesale,availability,offers_delivery,confirmed_at,category:categories(name_bg),listing_photos(storage_path,sort)')
      .limit(1000),
  ]);
  if (farms.error) throw farms.error;
  if (offers.error) throw offers.error;
  const photoBase = supabase.storage.from('listing-photos').getPublicUrl('').data.publicUrl.replace(/\/?$/, '/');
  const live = toMarket(farms.data as FarmRow[], offers.data as unknown as ListingRow[], photoBase);
  return { farmers: live.farmers, offersFor: (mode, sellers) => offersFor(live, mode, sellers) };
}

export function useMarket() {
  const [market, setMarket] = useState<MarketData>(supabase ? emptyMarket : fixtures);
  const [source, setSource] = useState<MarketSource>(supabase ? 'loading' : 'fixtures');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    fetchMarket()
      .then((live) => { if (!cancelled) { setMarket(live); setSource('live'); } })
      .catch((error) => {
        console.warn('Supabase unavailable:', error?.message ?? error);
        if (!cancelled) setSource('offline');
      });
    return () => { cancelled = true; };
  }, [attempt]);
  function retry() {
    if (!supabase) return;
    setMarket(emptyMarket);
    setSource('loading');
    setAttempt(value => value + 1);
  }
  return { market, source, retry };
}
