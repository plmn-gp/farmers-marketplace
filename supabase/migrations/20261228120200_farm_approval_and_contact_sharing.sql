-- New farms stay hidden until the team approves them; the seller shares a place or phone in the chat by button.

-- 1. The team (Dimitar, Plamen) is added by hand with SQL: insert into public.team_members (user_id) values ('<uuid>');
create table public.team_members (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.team_members enable row level security;
revoke all on public.team_members from anon, authenticated;

create function private.is_team() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members where user_id = (select auth.uid()));
$$;
grant execute on function private.is_team() to anon, authenticated;

-- 2. Approval. The example farms from the seed count as approved.
alter table public.farms add column approved_at timestamptz;
alter table public.farms add column approved_by uuid references auth.users on delete set null;
-- Filled by the automatic address check (an Edge Function holding the Google key) before a person approves.
alter table public.farms add column address_check text check (address_check in ('found', 'not_found', 'unclear'));
alter table public.farms add column address_checked_at timestamptz;
update public.farms set approved_at = now();

create function private.guard_farm_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.approved_at := null; new.approved_by := null; new.address_check := null; new.address_checked_at := null;
  elsif (new.approved_at is distinct from old.approved_at or new.approved_by is distinct from old.approved_by)
        and not private.is_team() and (select auth.uid()) is not null then
    raise exception 'only the team approves farms';
  elsif (new.address_check is distinct from old.address_check or new.address_checked_at is distinct from old.address_checked_at)
        and (select auth.uid()) is not null and not private.is_team() then
    raise exception 'the address check is set by the server';
  end if;
  return new;
end $$;
create trigger farms_guard_approval before insert or update on public.farms
  for each row execute function private.guard_farm_approval();
revoke execute on function private.guard_farm_approval() from public, anon, authenticated;

drop policy "farms are public" on public.farms;
create policy "approved farms are public; members and the team see the rest" on public.farms for select
  using (approved_at is not null or private.is_farm_member(id) or private.is_team());
create policy "the team approves and hides farms" on public.farms for update to authenticated
  using (private.is_team()) with check (private.is_team());

-- Listings of a hidden farm disappear from search, the catalogue and new requests.
create or replace function public.listing_is_public(l public.listings) returns boolean
language sql stable set search_path = '' as $$
  select l.availability <> 'paused' and l.confirmed_at > now() - interval '30 days'
    and exists (select 1 from public.farms f where f.id = l.farm_id and f.approved_at is not null);
$$;

-- The team reads private details to check a farm.
create policy "the team reads private details" on public.farm_private for select to authenticated
  using (private.is_team());

create function public.approve_farm(fid uuid, approve boolean) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'only the team approves farms'; end if;
  update public.farms set approved_at = case when approve then now() end,
    approved_by = case when approve then (select auth.uid()) end where id = fid;
end $$;
revoke execute on function public.approve_farm(uuid, boolean) from public, anon;
grant execute on function public.approve_farm(uuid, boolean) to authenticated;

-- Farms waiting for approval, for the team's screen.
create function public.is_team_member() returns boolean
language sql stable security invoker set search_path = '' as $$ select private.is_team(); $$;
grant execute on function public.is_team_member() to authenticated;

-- 3. "Изпрати адреса ми" / "Изпрати телефона ми": the seller posts the saved address or phone into the chat.
-- The app asks for confirmation first; nothing reaches the buyer unless the seller presses the button.
create function public.share_farm_contact(rid uuid, what text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  r public.requests;
  p public.farm_private;
  body text;
  mid bigint;
begin
  select * into r from public.requests where id = rid;
  if r.id is null or not private.is_farm_member(r.farm_id) then raise exception 'only the farm shares its contact'; end if;
  if r.status not in ('pending', 'changed', 'accepted') then raise exception 'the request is closed'; end if;
  select * into p from public.farm_private where farm_id = r.farm_id;
  body := case what
    when 'address' then 'Адрес за среща: ' || p.exact_address
    when 'phone' then 'Телефон: ' || p.phone end;
  if body is null then raise exception 'nothing saved to share'; end if;
  insert into public.request_messages (request_id, sender_id, body) values (rid, (select auth.uid()), body)
  returning id into mid;
  return mid;
end $$;
revoke execute on function public.share_farm_contact(uuid, text) from public, anon;
grant execute on function public.share_farm_contact(uuid, text) to authenticated;

-- The team can also hide a farm at once (approve_farm(fid, false)); reports go to public.reports.
create policy "the team reads reports" on public.reports for select to authenticated using (private.is_team());
