-- Fixes for what supabase/tests/security-checks.sql found on 30 December 2026. None of these exposed an address or phone.

-- 1. A person joins a farm only by accepting an invite. Owners could add anyone directly, without their agreement,
-- or turn one membership into another person's. They still change roles and remove members.
drop policy "owners add members" on public.farm_members;
revoke insert, update on public.farm_members from authenticated;
grant update (role) on public.farm_members to authenticated;

-- 2. The server dates a new listing, as it already does on every edit. A listing confirmed in the future never left
-- public view after 30 days.
create function private.date_new_listing() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.confirmed_at := now();
    new.created_at := now();
    new.updated_at := now();
  end if;
  return new;
end $$;
revoke execute on function private.date_new_listing() from public, anon, authenticated;
create trigger listings_date_new before insert on public.listings
  for each row execute function private.date_new_listing();

-- 3. The server dates chat messages too, and a sent message is neither edited nor deleted.
revoke insert, update, delete on public.request_messages from authenticated;
grant insert (request_id, sender_id, body) on public.request_messages to authenticated;

-- 4. A photo belongs to its listing's own folder: "<farm_id>/<listing_id>/<file>". Once saved, only its order changes.
alter policy "members add photos" on public.listing_photos
  with check (exists (select 1 from public.listings l where l.id = listing_id and private.is_farm_member(l.farm_id)
    and storage_path ~ ('^' || l.farm_id || '/' || l.id || '/[A-Za-z0-9][A-Za-z0-9._-]*$')));
revoke update on public.listing_photos from authenticated;
grant update (sort) on public.listing_photos to authenticated;

-- 5. The settlement is part of the address the team checked. An approved farm that moves to another settlement or
-- district goes back to the team, still visible, exactly as when the address or phone changes.
create or replace function private.guard_farm_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.approved_at := null; new.approved_by := null; new.address_check := null; new.address_checked_at := null;
    new.review_requested_at := null;
    return new;
  end if;
  if current_setting('app.farm_recheck', true) = 'on' then
    return new; -- set by private.recheck_farm
  end if;
  if (select auth.uid()) is null or private.is_team() then
    return new;
  end if;
  if new.review_requested_at is distinct from old.review_requested_at then
    raise exception 'only the team clears a review';
  elsif new.approved_at is distinct from old.approved_at or new.approved_by is distinct from old.approved_by then
    raise exception 'only the team approves farms';
  elsif new.address_check is distinct from old.address_check or new.address_checked_at is distinct from old.address_checked_at then
    raise exception 'the address check is set by the server';
  end if;
  if new.settlement_id is distinct from old.settlement_id or new.district_id is distinct from old.district_id then
    new.address_check := null;
    new.address_checked_at := null;
    if old.approved_at is not null then new.review_requested_at := now(); end if;
  end if;
  return new;
end $$;
