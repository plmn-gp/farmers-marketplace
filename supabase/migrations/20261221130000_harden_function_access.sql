-- Fixes from the Supabase security and performance advisors after the first push.

-- 1. Access helpers move to a schema the Data API does not expose, so nobody can call them
--    through /rest/v1/rpc. Policies keep working because they reference the functions, not their names.
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_farm_member(uuid) set schema private;
alter function public.is_farm_owner(uuid) set schema private;
alter function public.has_accepted_request(uuid) set schema private;
alter function public.is_request_party(uuid) set schema private;

-- Functions that call the helpers by name must follow them.
create or replace function private.is_request_party(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.requests r
    where r.id = rid
      and (r.buyer_id = (select auth.uid())
        or exists (select 1 from public.farm_members m where m.farm_id = r.farm_id and m.user_id = (select auth.uid())))
  );
$$;

create or replace function public.guard_request() returns trigger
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
  seller := private.is_farm_member(old.farm_id);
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

create or replace function public.farm_contact(fid uuid)
returns table (exact_address text, lng double precision, lat double precision, phone text)
language sql stable security definer set search_path = '' as $$
  select p.exact_address,
         extensions.st_x(p.exact_point::extensions.geometry),
         extensions.st_y(p.exact_point::extensions.geometry),
         case when p.show_phone or private.is_farm_member(fid) then p.phone end
  from public.farm_private p
  where p.farm_id = fid
    and (private.is_farm_member(fid) or private.has_accepted_request(fid));
$$;

-- 2. Trigger functions run only from their triggers; nobody needs to call them directly.
revoke execute on function public.handle_new_user(), public.add_farm_owner(), public.guard_request(),
  public.touch_updated_at(), public.touch_listing() from public, anon, authenticated;

-- 3. farm_contact is for signed-in buyers only (it returns nothing without an accepted request).
revoke execute on function public.farm_contact(uuid) from public, anon;
grant execute on function public.farm_contact(uuid) to authenticated;

-- 4. Evaluate auth.uid() once per query instead of once per row.
alter policy "edit own profile" on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter policy "signed-in users create farms" on public.farms
  with check ((select auth.uid()) is not null);
alter policy "members see their farm team" on public.farm_members
  using (user_id = (select auth.uid()) or private.is_farm_member(farm_id));
alter policy "owners remove members, members leave" on public.farm_members
  using (private.is_farm_owner(farm_id) or user_id = (select auth.uid()));
alter policy "own favourites" on public.favourites
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy "buyer and sellers see a request" on public.requests
  using (buyer_id = (select auth.uid()) or private.is_farm_member(farm_id));
alter policy "buyers send requests for public listings" on public.requests
  with check (
    buyer_id = (select auth.uid())
    and exists (select 1 from public.listings l where l.id = listing_id and public.listing_is_public(l))
  );
alter policy "buyer and sellers update a request" on public.requests
  using (buyer_id = (select auth.uid()) or private.is_farm_member(farm_id));
alter policy "parties write messages" on public.request_messages
  with check (sender_id = (select auth.uid()) and private.is_request_party(request_id));
alter policy "own push tokens" on public.push_tokens
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy "file a report" on public.reports
  with check (reporter_id = (select auth.uid()));

-- 5. One select policy for photos instead of two overlapping ones.
drop policy "members manage photos" on public.listing_photos;
create policy "members add photos" on public.listing_photos for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and private.is_farm_member(l.farm_id)));
create policy "members edit photos" on public.listing_photos for update to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and private.is_farm_member(l.farm_id)))
  with check (exists (select 1 from public.listings l where l.id = listing_id and private.is_farm_member(l.farm_id)));
create policy "members delete photos" on public.listing_photos for delete to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and private.is_farm_member(l.farm_id)));
