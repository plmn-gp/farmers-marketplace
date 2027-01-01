-- Minimal stand-ins for what Supabase provides, so the migrations can be checked on a plain PostGIS container
-- (npm run check:db). Not used on a real Supabase project.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;

-- The default privileges of the hosted project (read there on 30 December 2026): the API roles cannot read or write a
-- new table until a migration grants it.
alter default privileges in schema public grant truncate, references, trigger, maintain on tables
  to anon, authenticated, service_role;

create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

create schema storage;
create table storage.buckets (
  id text primary key, name text not null, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, owner_id text
);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to anon, authenticated, service_role;
grant all on storage.objects to anon, authenticated, service_role;

create schema cron;
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as
  $$ select 1::bigint $$;

create publication supabase_realtime;
