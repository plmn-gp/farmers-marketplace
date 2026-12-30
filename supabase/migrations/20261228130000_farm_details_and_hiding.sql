-- Sellers edit the farm's private details; a farm needs them to be approved; the team can hide any farm at once.

-- 1. The old "show phone" setting no longer does anything: the app never shows the phone automatically.
alter table public.farm_private drop column show_phone;

-- 2. Hiding is separate from approval: a hidden farm keeps its approval and can be shown again.
alter table public.farms add column hidden_at timestamptz;
alter table public.farms add column hidden_by uuid references auth.users on delete set null;

create or replace function private.guard_farm_hiding() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.hidden_at := null; new.hidden_by := null;
  elsif (new.hidden_at is distinct from old.hidden_at or new.hidden_by is distinct from old.hidden_by)
        and (select auth.uid()) is not null and not private.is_team() then
    raise exception 'only the team hides farms';
  end if;
  return new;
end $$;
revoke execute on function private.guard_farm_hiding() from public, anon, authenticated;
create trigger farms_guard_hiding before insert or update on public.farms
  for each row execute function private.guard_farm_hiding();

drop policy "approved farms are public; members and the team see the rest" on public.farms;
create policy "approved, unhidden farms are public; members and the team see the rest" on public.farms for select
  using ((approved_at is not null and hidden_at is null) or private.is_farm_member(id) or private.is_team());

create or replace function public.listing_is_public(l public.listings) returns boolean
language sql stable set search_path = '' as $$
  select l.availability <> 'paused' and l.confirmed_at > now() - interval '30 days'
    and exists (select 1 from public.farms f where f.id = l.farm_id and f.approved_at is not null and f.hidden_at is null);
$$;

create function public.hide_farm(fid uuid, hide boolean) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'only the team hides farms'; end if;
  update public.farms set hidden_at = case when hide then now() end,
    hidden_by = case when hide then (select auth.uid()) end where id = fid;
end $$;
revoke execute on function public.hide_farm(uuid, boolean) from public, anon;
grant execute on function public.hide_farm(uuid, boolean) to authenticated;

-- 3. A farm is approved only with a saved address and phone, which the team checks.
create or replace function public.approve_farm(fid uuid, approve boolean) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'only the team approves farms'; end if;
  if approve and not exists (select 1 from public.farm_private p where p.farm_id = fid
      and coalesce(trim(p.exact_address), '') <> '' and coalesce(trim(p.phone), '') <> '') then
    raise exception 'a farm needs an address and phone before approval';
  end if;
  update public.farms set approved_at = case when approve then now() end,
    approved_by = case when approve then (select auth.uid()) end, review_requested_at = null where id = fid;
end $$;

