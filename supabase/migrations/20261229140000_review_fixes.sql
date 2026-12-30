-- Fixes from the code review of feature/requests-chat.

-- 1–2. The public place is always derived from the chosen settlement (and district). A signed-in member can neither
-- clear the settlement to publish a point of their own, nor move the point or edit the place text or province.
create or replace function private.farm_public_point() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s public.settlements;
  d public.districts;
begin
  if new.settlement_id is null then
    if (select auth.uid()) is not null and not private.is_team() then
      if tg_op = 'INSERT' or old.settlement_id is not null then
        raise exception 'choose the settlement from the list';
      end if;
      -- An old farm that was never placed keeps its point until a settlement is chosen.
      if new.public_point is distinct from old.public_point or new.settlement is distinct from old.settlement
         or new.region_code is distinct from old.region_code then
        raise exception 'choose the settlement from the list';
      end if;
    end if;
    return new;
  end if;
  select * into s from public.settlements where id = new.settlement_id;
  if new.district_id is not null then
    select * into d from public.districts where id = new.district_id;
    if d.settlement_id <> s.id then raise exception 'the district is not in this settlement'; end if;
  end if;
  new.public_point := coalesce(d.point, s.point);
  new.settlement := case when d.id is null then s.name else s.name || ', р-н ' || d.name end;
  new.region_code := s.region_code;
  return new;
end $$;

-- 3. The parties change only what the app changes; the clock (waiting_since, reminded_at) and created_at belong to
-- the server.
revoke update on public.requests from authenticated;
grant update (status, cancel_reason, proposed_time) on public.requests to authenticated;

-- 6. The first save of an address or phone also clears the old automatic result and, on an approved farm, asks
-- for a review.
create or replace function private.recheck_farm() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.exact_address is not distinct from old.exact_address and new.phone is not distinct from old.phone then
      return new;
    end if;
  end if;
  perform set_config('app.farm_recheck', 'on', true);
  update public.farms set address_check = null, address_checked_at = null,
    review_requested_at = case when approved_at is not null then now() else review_requested_at end
  where id = new.farm_id;
  perform set_config('app.farm_recheck', 'off', true);
  return new;
end $$;
drop trigger farm_private_recheck on public.farm_private;
create trigger farm_private_recheck after insert or update on public.farm_private
  for each row execute function private.recheck_farm();
