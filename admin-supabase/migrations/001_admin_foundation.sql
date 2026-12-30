-- Apply only to the dedicated Agri Data Supabase project.
begin;
create schema if not exists atlas_private;
revoke all on schema atlas_private from public;

create table public.atlas_staff (
  user_id uuid primary key references auth.users(id),
  role text not null check (role in ('owner','publisher','editor','viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.atlas_staff enable row level security;
revoke all on public.atlas_staff from anon, authenticated;
grant select on public.atlas_staff to authenticated;
create policy own_membership on public.atlas_staff for select to authenticated using (user_id = auth.uid());

create function atlas_private.role() returns text language sql stable security definer
set search_path = '' as $$
  select role from public.atlas_staff where user_id = auth.uid() and active;
$$;
revoke all on function atlas_private.role() from public;
grant usage on schema atlas_private to authenticated;
grant execute on function atlas_private.role() to authenticated;

create table public.atlas_revisions (
  id uuid primary key default gen_random_uuid(),
  dataset_key text not null check (length(dataset_key) between 1 and 200),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  reason text not null check (length(reason) between 1 and 2000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.atlas_revisions enable row level security;
revoke all on public.atlas_revisions from anon, authenticated;
grant select, insert on public.atlas_revisions to authenticated;
create policy staff_read_revisions on public.atlas_revisions for select to authenticated
using (atlas_private.role() is not null);
create policy editors_insert_revisions on public.atlas_revisions for insert to authenticated
with check (atlas_private.role() in ('owner','publisher','editor') and created_by = auth.uid());

create table public.atlas_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  target_id text not null,
  created_at timestamptz not null default now()
);
alter table public.atlas_audit enable row level security;
revoke all on public.atlas_audit from anon, authenticated;
grant select on public.atlas_audit to authenticated;
create policy staff_read_audit on public.atlas_audit for select to authenticated using (atlas_private.role() is not null);
create function atlas_private.audit_revision() returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.atlas_audit(actor_id,action,target_id) values (auth.uid(),'revision.created',new.id::text);
  return new;
end;
$$;
revoke all on function atlas_private.audit_revision() from public;
create trigger revision_created after insert on public.atlas_revisions for each row execute function atlas_private.audit_revision();

-- Release jobs are controlled by a future server-side publishing worker.
-- Staff can inspect them but no browser or staff session can mark one live.
create table public.atlas_releases (
  id uuid primary key default gen_random_uuid(),
  revision_id uuid not null references public.atlas_revisions(id),
  state text not null default 'queued' check (state in ('queued','deploying','failed','live')),
  deployment_id text,
  created_at timestamptz not null default now()
);
alter table public.atlas_releases enable row level security;
revoke all on public.atlas_releases from anon, authenticated;
grant select on public.atlas_releases to authenticated;
create policy staff_read_releases on public.atlas_releases for select to authenticated using (atlas_private.role() is not null);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('atlas-sources','atlas-sources',false,52428800,array['application/pdf','text/csv','application/json','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
create policy atlas_sources_read on storage.objects for select to authenticated
using (bucket_id = 'atlas-sources' and atlas_private.role() is not null);
create policy atlas_sources_insert on storage.objects for insert to authenticated
with check (bucket_id = 'atlas-sources' and atlas_private.role() in ('owner','publisher','editor') and (storage.foldername(name))[1] = auth.uid()::text);
-- No update/delete policy: retain original source evidence.
commit;
