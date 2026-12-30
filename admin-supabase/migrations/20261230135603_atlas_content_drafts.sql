-- Apply after 001_admin_foundation.sql in the dedicated atlas project.
begin;
create function atlas_private.check_content_parent() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare current_id text; current_created timestamptz;
begin
  if new.dataset_key <> 'site-content' then return new; end if;
  -- ponytail: one document per site; split by page if concurrent editing grows.
  perform pg_catalog.pg_advisory_xact_lock(726441901);
  select id::text, created_at into current_id, current_created from public.atlas_revisions
    where dataset_key = 'site-content' order by created_at desc, id desc limit 1;
  if (new.payload->>'baseRevision') is distinct from current_id then
    raise exception 'Content changed since it was opened' using errcode = '40001';
  end if;
  new.created_at := greatest(clock_timestamp(), coalesce(current_created + interval '1 microsecond', clock_timestamp()));
  if jsonb_typeof(new.payload->'document') is distinct from 'object' then
    raise exception 'Content document is required' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function atlas_private.check_content_parent() from public;
create trigger content_revision_parent before insert on public.atlas_revisions
for each row execute function atlas_private.check_content_parent();
create index atlas_revisions_content_latest on public.atlas_revisions(created_at desc, id desc)
where dataset_key = 'site-content';
commit;
