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
-- Set when an approved farm changes its address or phone: it stays visible while the team checks it again.
alter table public.farms add column review_requested_at timestamptz;
update public.farms set approved_at = now();

create function private.guard_farm_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.approved_at := null; new.approved_by := null; new.address_check := null; new.address_checked_at := null;
    new.review_requested_at := null;
  elsif current_setting('app.farm_recheck', true) = 'on' then
    null; -- set by private.recheck_farm below
  elsif new.review_requested_at is distinct from old.review_requested_at and not private.is_team() and (select auth.uid()) is not null then
    raise exception 'only the team clears a review';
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
    approved_by = case when approve then (select auth.uid()) end, review_requested_at = null where id = fid;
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
  if private.blocked_between(r.farm_id, r.buyer_id) then raise exception 'blocked'; end if;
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

-- 4. Blocking. Either side of a request can block the other: a blocked buyer cannot send the farm new requests,
-- and neither side can write in chats between them. Existing chats stay readable.
create table public.blocks (
  blocker_id uuid not null references auth.users on delete cascade,
  blocked_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
revoke all on public.blocks from anon, authenticated;
grant select, insert, delete on public.blocks to authenticated;
create policy "own blocks" on public.blocks for all to authenticated
  using (blocker_id = (select auth.uid())) with check (blocker_id = (select auth.uid()));
create policy "the team reads blocks" on public.blocks for select to authenticated using (private.is_team());

-- True when the buyer and any member of the farm have blocked each other in either direction.
create function private.blocked_between(fid uuid, buyer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks b join public.farm_members m on m.farm_id = fid
    where (b.blocker_id = m.user_id and b.blocked_id = buyer) or (b.blocker_id = buyer and b.blocked_id = m.user_id));
$$;
grant execute on function private.blocked_between(uuid, uuid) to authenticated;

create policy "no requests between blocked people" on public.requests as restrictive for insert to authenticated
  with check (not private.blocked_between(
    (select l.farm_id from public.listings l where l.id = listing_id), (select auth.uid())));
create policy "no messages between blocked people" on public.request_messages as restrictive for insert to authenticated
  with check (not exists (select 1 from public.requests r
    where r.id = request_id and private.blocked_between(r.farm_id, r.buyer_id)));

-- "Блокирай" from a request: the caller blocks the other side (the buyer, or every member of the farm).
create function public.block_request_party(rid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.requests;
  me uuid := (select auth.uid());
begin
  select * into r from public.requests where id = rid;
  if r.id is null or not private.is_request_party(rid) then raise exception 'not a party to this request'; end if;
  if r.buyer_id = me then
    insert into public.blocks (blocker_id, blocked_id)
    select me, m.user_id from public.farm_members m where m.farm_id = r.farm_id and m.user_id <> me
    on conflict do nothing;
  else
    insert into public.blocks (blocker_id, blocked_id) values (me, r.buyer_id) on conflict do nothing;
  end if;
end $$;
revoke execute on function public.block_request_party(uuid) from public, anon;
grant execute on function public.block_request_party(uuid) to authenticated;

-- 5. An approved farm that changes its address or phone goes back to the team's list, still visible.
create function private.recheck_farm() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.exact_address is distinct from old.exact_address or new.phone is distinct from old.phone then
    perform set_config('app.farm_recheck', 'on', true);
    update public.farms set review_requested_at = now(), address_check = null, address_checked_at = null
    where id = new.farm_id and approved_at is not null;
    perform set_config('app.farm_recheck', 'off', true);
  end if;
  return new;
end $$;
revoke execute on function private.recheck_farm() from public, anon, authenticated;
create trigger farm_private_recheck after update on public.farm_private
  for each row execute function private.recheck_farm();

-- 6. Chat is written only while the request is open; closed chats stay readable.
create policy "messages only on open requests" on public.request_messages as restrictive for insert to authenticated
  with check (exists (select 1 from public.requests r
    where r.id = request_id and r.status in ('pending', 'changed', 'accepted')));

-- 7. Personal names stay private: you see your own profile, a farm sees the names of buyers who sent it
-- requests, and the team sees all. Buyers see the farm's name, never the seller's.
drop policy "profiles are public" on public.profiles;
revoke select on public.profiles from anon;
create policy "own profile, buyers of my farms, the team" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_team() or exists (
    select 1 from public.requests r where r.buyer_id = profiles.id and private.is_farm_member(r.farm_id)));
