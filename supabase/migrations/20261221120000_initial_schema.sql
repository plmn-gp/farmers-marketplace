-- Местен пазар: initial schema. See docs/ARCHITECTURE.md for the decisions behind it.
-- Coordinates are longitude first (SRID 4326). Prices are integer euro cents.

create extension if not exists postgis with schema extensions;

create type public.sales_mode as enum ('retail', 'wholesale', 'both');
create type public.listing_availability as enum ('available', 'sold_out', 'seasonal', 'paused');
create type public.farm_role as enum ('owner', 'member');
create type public.fulfilment as enum ('pickup', 'market', 'delivery');
create type public.request_status as enum ('pending', 'accepted', 'declined', 'changed', 'completed', 'cancelled');

-- Shared trigger: keep updated_at current.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- people

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_path text,
  created_at timestamptz not null default now()
);

-- Every new account (email, Google or Apple) gets a profile.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- farms

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 2000),
  settlement text not null check (char_length(settlement) between 2 and 80),
  region_code text not null check (region_code ~ '^BG-(0[1-9]|1[0-9]|2[0-8])$'),
  -- Approximate point (settlement centre or rounded ~1 km). The only location shown on the map.
  public_point extensions.geography(Point, 4326) not null,
  sales public.sales_mode not null default 'retail',
  offers_pickup boolean not null default true,
  offers_delivery boolean not null default false,
  delivery_radius_km smallint check (delivery_radius_km between 1 and 200),
  market_note text check (char_length(market_note) <= 300), -- e.g. "Пазар Търново, събота 8–12"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index farms_public_point_idx on public.farms using gist (public_point);
create index farms_region_idx on public.farms (region_code);
create trigger farms_touch before update on public.farms
  for each row execute function public.touch_updated_at();

-- Private details. Members read them directly; buyers only through farm_contact() while a request is accepted.
create table public.farm_private (
  farm_id uuid primary key references public.farms on delete cascade,
  exact_address text check (char_length(exact_address) <= 300),
  exact_point extensions.geography(Point, 4326),
  phone text check (phone ~ '^\+?[0-9 ]{6,20}$'),
  show_phone boolean not null default false
);

create table public.farm_members (
  farm_id uuid not null references public.farms on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.farm_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (farm_id, user_id)
);
create index farm_members_user_idx on public.farm_members (user_id);

-- The person who creates a farm becomes its owner.
create function public.add_farm_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    insert into public.farm_members (farm_id, user_id, role) values (new.id, auth.uid(), 'owner');
  end if;
  return new;
end $$;
create trigger farms_add_owner after insert on public.farms
  for each row execute function public.add_farm_owner();

-- ---------------------------------------------------------------- catalogue

create table public.categories (
  id smallint generated always as identity primary key,
  slug text not null unique,
  name_bg text not null unique,
  sort smallint not null default 0
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms on delete cascade,
  category_id smallint not null references public.categories,
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 2000),
  price_cents integer not null check (price_cents > 0),
  unit text not null check (char_length(unit) between 1 and 20), -- "кг", "бр.", "500 г"
  min_quantity numeric(10, 2) not null default 1 check (min_quantity > 0),
  wholesale boolean not null default false,
  availability public.listing_availability not null default 'available',
  offers_delivery boolean not null default false,
  -- Any seller edit reconfirms the listing. Listings older than 30 days drop out of public view.
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_farm_idx on public.listings (farm_id);
create index listings_category_idx on public.listings (category_id);

create function public.touch_listing() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.confirmed_at := now();
  return new;
end $$;
create trigger listings_touch before update on public.listings
  for each row execute function public.touch_listing();

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings on delete cascade,
  storage_path text not null, -- "<farm_id>/<listing_id>/<file>" in the listing-photos bucket
  sort smallint not null default 0,
  credit text check (char_length(credit) <= 200)
);
create index listing_photos_listing_idx on public.listing_photos (listing_id, sort);

create table public.favourites (
  user_id uuid not null references auth.users on delete cascade,
  listing_id uuid not null references public.listings on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- ---------------------------------------------------------------- requests

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings on delete cascade,
  farm_id uuid not null references public.farms on delete cascade, -- filled from the listing
  buyer_id uuid not null references auth.users on delete cascade,
  quantity numeric(10, 2) not null check (quantity > 0),
  fulfilment public.fulfilment not null,
  preferred_time text check (char_length(preferred_time) <= 120),
  note text check (char_length(note) <= 500),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_farm_idx on public.requests (farm_id, status);
create index requests_buyer_idx on public.requests (buyer_id, status);

create table public.request_messages (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.requests on delete cascade,
  sender_id uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index request_messages_request_idx on public.request_messages (request_id, created_at);

create table public.push_tokens (
  user_id uuid not null references auth.users on delete cascade,
  expo_token text not null unique,
  platform text not null check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now(),
  primary key (user_id, expo_token)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users on delete cascade,
  target_type text not null check (target_type in ('farm', 'listing', 'request', 'message', 'profile')),
  target_id text not null,
  reason text not null check (char_length(reason) between 3 and 1000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- access helpers

create function public.is_farm_member(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.farm_members where farm_id = fid and user_id = auth.uid());
$$;

create function public.is_farm_owner(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.farm_members where farm_id = fid and user_id = auth.uid() and role = 'owner');
$$;

create function public.has_accepted_request(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.requests where farm_id = fid and buyer_id = auth.uid() and status = 'accepted');
$$;

create function public.is_request_party(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.requests r
    where r.id = rid
      and (r.buyer_id = auth.uid()
        or exists (select 1 from public.farm_members m where m.farm_id = r.farm_id and m.user_id = auth.uid()))
  );
$$;

-- A listing is public when it is not paused and was confirmed in the last 30 days.
create function public.listing_is_public(l public.listings) returns boolean
language sql stable set search_path = '' as $$
  select l.availability <> 'paused' and l.confirmed_at > now() - interval '30 days';
$$;

-- Requests: take farm_id from the listing, and only let sellers or buyers change what is theirs to change.
create function public.guard_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  seller boolean;
begin
  if tg_op = 'INSERT' then
    select farm_id into new.farm_id from public.listings where id = new.listing_id;
    new.status := 'pending';
    return new;
  end if;
  if new.listing_id <> old.listing_id or new.buyer_id <> old.buyer_id or new.farm_id <> old.farm_id then
    raise exception 'request parties cannot change';
  end if;
  seller := public.is_farm_member(old.farm_id);
  if new.status <> old.status then
    if seller and new.status not in ('accepted', 'declined', 'changed', 'completed') then
      raise exception 'sellers can accept, decline, propose a change or complete';
    elsif not seller and new.status <> 'cancelled' then
      raise exception 'buyers can only cancel';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger requests_guard before insert or update on public.requests
  for each row execute function public.guard_request();

-- ---------------------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.farm_private enable row level security;
alter table public.farm_members enable row level security;
alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.listing_photos enable row level security;
alter table public.favourites enable row level security;
alter table public.requests enable row level security;
alter table public.request_messages enable row level security;
alter table public.push_tokens enable row level security;
alter table public.reports enable row level security;

create policy "profiles are public" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "farms are public" on public.farms for select using (true);
create policy "signed-in users create farms" on public.farms for insert to authenticated
  with check (auth.uid() is not null);
create policy "members edit farm" on public.farms for update to authenticated
  using (public.is_farm_member(id)) with check (public.is_farm_member(id));
create policy "owners delete farm" on public.farms for delete to authenticated
  using (public.is_farm_owner(id));

create policy "members read private details" on public.farm_private for select to authenticated
  using (public.is_farm_member(farm_id));
create policy "members add private details" on public.farm_private for insert to authenticated
  with check (public.is_farm_member(farm_id));
create policy "members edit private details" on public.farm_private for update to authenticated
  using (public.is_farm_member(farm_id)) with check (public.is_farm_member(farm_id));

create policy "members see their farm team" on public.farm_members for select to authenticated
  using (user_id = auth.uid() or public.is_farm_member(farm_id));
create policy "owners add members" on public.farm_members for insert to authenticated
  with check (public.is_farm_owner(farm_id));
create policy "owners change roles" on public.farm_members for update to authenticated
  using (public.is_farm_owner(farm_id)) with check (public.is_farm_owner(farm_id));
create policy "owners remove members, members leave" on public.farm_members for delete to authenticated
  using (public.is_farm_owner(farm_id) or user_id = auth.uid());

create policy "categories are public" on public.categories for select using (true);

create policy "public listings, or own farm's" on public.listings for select
  using (public.listing_is_public(listings) or public.is_farm_member(farm_id));
create policy "members add listings" on public.listings for insert to authenticated
  with check (public.is_farm_member(farm_id));
create policy "members edit listings" on public.listings for update to authenticated
  using (public.is_farm_member(farm_id)) with check (public.is_farm_member(farm_id));
create policy "members delete listings" on public.listings for delete to authenticated
  using (public.is_farm_member(farm_id));

-- Photos follow their listing's visibility (the subquery is itself filtered by listing policies).
create policy "photos of visible listings" on public.listing_photos for select
  using (exists (select 1 from public.listings l where l.id = listing_id));
create policy "members manage photos" on public.listing_photos for all to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and public.is_farm_member(l.farm_id)))
  with check (exists (select 1 from public.listings l where l.id = listing_id and public.is_farm_member(l.farm_id)));

create policy "own favourites" on public.favourites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "buyer and sellers see a request" on public.requests for select to authenticated
  using (buyer_id = auth.uid() or public.is_farm_member(farm_id));
create policy "buyers send requests for public listings" on public.requests for insert to authenticated
  with check (
    buyer_id = auth.uid()
    and exists (select 1 from public.listings l where l.id = listing_id and public.listing_is_public(l))
  );
create policy "buyer and sellers update a request" on public.requests for update to authenticated
  using (buyer_id = auth.uid() or public.is_farm_member(farm_id));

create policy "parties read messages" on public.request_messages for select to authenticated
  using (public.is_request_party(request_id));
create policy "parties write messages" on public.request_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_request_party(request_id));

create policy "own push tokens" on public.push_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "file a report" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

-- What a buyer with an accepted request may see: the exact address, and the phone only if the farm shows it.
create function public.farm_contact(fid uuid)
returns table (exact_address text, lng double precision, lat double precision, phone text)
language sql stable security definer set search_path = '' as $$
  select p.exact_address,
         extensions.st_x(p.exact_point::extensions.geometry),
         extensions.st_y(p.exact_point::extensions.geometry),
         case when p.show_phone or public.is_farm_member(fid) then p.phone end
  from public.farm_private p
  where p.farm_id = fid
    and (public.is_farm_member(fid) or public.has_accepted_request(fid));
$$;

-- ---------------------------------------------------------------- search

-- One call for every map and catalogue scope. Runs with the caller's rights, so RLS still applies.
-- Pass at most one scope: a province, a radius around a point, or the visible bounding box.
create function public.search_listings(
  p_region text default null,
  p_lng double precision default null,
  p_lat double precision default null,
  p_radius_km double precision default null,
  p_min_lng double precision default null,
  p_min_lat double precision default null,
  p_max_lng double precision default null,
  p_max_lat double precision default null,
  p_category_id smallint default null,
  p_wholesale boolean default null,
  p_query text default null
) returns table (
  listing_id uuid,
  title text,
  price_cents integer,
  unit text,
  min_quantity numeric,
  wholesale boolean,
  availability public.listing_availability,
  offers_delivery boolean,
  category_id smallint,
  confirmed_at timestamptz,
  farm_id uuid,
  farm_name text,
  settlement text,
  region_code text,
  lng double precision,
  lat double precision,
  distance_m double precision
)
language sql stable security invoker set search_path = '' as $$
  with origin as (
    select case when p_lng is not null and p_lat is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end as g
  )
  select l.id as listing_id, l.title, l.price_cents, l.unit, l.min_quantity, l.wholesale, l.availability,
         l.offers_delivery or f.offers_delivery as offers_delivery, l.category_id, l.confirmed_at,
         f.id as farm_id, f.name as farm_name, f.settlement, f.region_code,
         extensions.st_x(f.public_point::extensions.geometry) as lng,
         extensions.st_y(f.public_point::extensions.geometry) as lat,
         case when o.g is not null then extensions.st_distance(f.public_point, o.g) end as distance_m
  from public.listings l
  join public.farms f on f.id = l.farm_id
  cross join origin o
  where public.listing_is_public(l)
    and (p_region is null or f.region_code = p_region)
    and (p_radius_km is null or o.g is null or extensions.st_dwithin(f.public_point, o.g, p_radius_km * 1000))
    and (p_min_lng is null or f.public_point::extensions.geometry operator(extensions.&&)
         extensions.st_makeenvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326))
    and (p_category_id is null or l.category_id = p_category_id)
    and (p_wholesale is null or l.wholesale = p_wholesale)
    and (p_query is null or l.title ilike '%' || p_query || '%')
  order by distance_m nulls last, l.confirmed_at desc
  limit 500;
$$;

-- ---------------------------------------------------------------- grants for the Data API

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.farms, public.categories, public.listings, public.listing_photos to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
grant execute on function public.search_listings, public.listing_is_public to anon, authenticated;
grant execute on function public.farm_contact to authenticated;
grant execute on function public.is_farm_member, public.is_farm_owner, public.has_accepted_request,
  public.is_request_party to anon, authenticated;
