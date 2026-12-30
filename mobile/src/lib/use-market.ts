// Loads the catalogue. Bundled examples are used only when Supabase is not configured.
import { useEffect, useState } from 'react';
import { exampleFarmers, exampleListings } from '../data/example-listings';
import { regions } from '../data/regions';
import type { Catalogue } from './catalogue';
import { toMarket, type FarmRow, type ListingRow } from './market';
import { supabase } from './supabase';

export type MarketSource = 'fixtures' | 'loading' | 'live' | 'offline';

const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]));
const examples: Catalogue = { farmers: exampleFarmers, listings: exampleListings(exampleFarmers), regionNames };
const empty: Catalogue = { farmers: [], listings: [], regionNames };

export async function fetchMarket(): Promise<Catalogue> {
  if (!supabase) throw new Error('Supabase is not configured');
  const [farms, listings] = await Promise.all([
    supabase.from('farms').select('id,name,description,settlement,region_code,sales,public_point,offers_pickup,offers_delivery,market_note,approved_at,hidden_at'),
    // Row Level Security limits guests to public listings; members also receive their own hidden ones.
    supabase.from('listings')
      .select('id,farm_id,title,price_cents,unit,min_quantity,wholesale,availability,confirmed_at,category:categories(name_bg),listing_photos(storage_path,sort)')
      .limit(1000),
  ]);
  if (farms.error) throw farms.error;
  if (listings.error) throw listings.error;
  const photoBase = supabase.storage.from('listing-photos').getPublicUrl('').data.publicUrl.replace(/\/?$/, '/');
  return { ...toMarket(farms.data as FarmRow[], listings.data as unknown as ListingRow[], photoBase), regionNames };
}

export function useMarket() {
  const [market, setMarket] = useState<Catalogue>(supabase ? empty : examples);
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
    setMarket(empty);
    setSource('loading');
    setAttempt(value => value + 1);
  }
  return { market, source, retry };
}
