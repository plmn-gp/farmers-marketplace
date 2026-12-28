-- A changed address or phone clears the automatic address result on every farm (it is checked again by the
-- check-address function); approved farms also go back to the team's review list and stay visible.
create or replace function private.recheck_farm() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.exact_address is distinct from old.exact_address or new.phone is distinct from old.phone then
    perform set_config('app.farm_recheck', 'on', true);
    update public.farms set address_check = null, address_checked_at = null,
      review_requested_at = case when approved_at is not null then now() else review_requested_at end
    where id = new.farm_id;
    perform set_config('app.farm_recheck', 'off', true);
  end if;
  return new;
end $$;
