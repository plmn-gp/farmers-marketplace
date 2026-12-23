-- Farm owners invite family or co-op members by email; the invited person accepts after signing in.

create table public.farm_invites (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role public.farm_role not null default 'member',
  invited_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create unique index farm_invites_open_idx on public.farm_invites (farm_id, lower(email)) where accepted_at is null;
create index farm_invites_email_idx on public.farm_invites (lower(email)) where accepted_at is null;

alter table public.farm_invites enable row level security;

-- The signed-in person's verified email, from the auth record (never from editable user metadata).
create function private.my_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = (select auth.uid());
$$;
revoke execute on function private.my_email() from public, anon;
grant execute on function private.my_email() to authenticated;

create policy "owners and invitees see invites" on public.farm_invites for select to authenticated
  using (private.is_farm_owner(farm_id) or lower(email) = (select private.my_email()));
create policy "owners invite" on public.farm_invites for insert to authenticated
  with check (private.is_farm_owner(farm_id) and invited_by = (select auth.uid()));
create policy "owners withdraw invites" on public.farm_invites for delete to authenticated
  using (private.is_farm_owner(farm_id));

grant select, insert, delete on public.farm_invites to authenticated;

-- Accepting adds the caller to the farm. Only the invited email can accept, and only once.
create function public.accept_farm_invite(invite_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  inv public.farm_invites;
begin
  if (select auth.uid()) is null then
    raise exception 'sign in to accept an invite';
  end if;
  select * into inv from public.farm_invites
  where id = invite_id and accepted_at is null and lower(email) = private.my_email()
  for update;
  if not found then
    raise exception 'invite not found or already used';
  end if;
  insert into public.farm_members (farm_id, user_id, role)
  values (inv.farm_id, (select auth.uid()), inv.role)
  on conflict (farm_id, user_id) do nothing;
  update public.farm_invites set accepted_at = now() where id = invite_id;
  return inv.farm_id;
end $$;
revoke execute on function public.accept_farm_invite(uuid) from public, anon;
grant execute on function public.accept_farm_invite(uuid) to authenticated;
