-- Profile photos, photo replacement, and deleting one's own account (GDPR).

-- 1. Public avatars bucket. Paths are "<user_id>/<file>"; each person manages only their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "read own avatar files" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "replace own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Replacing a listing photo (upsert) also needs a select policy for farm members.
create policy "members read listing photo files" on storage.objects for select to authenticated
  using (bucket_id = 'listing-photos' and private.is_farm_member(((storage.foldername(name))[1])::uuid));

-- 2. Delete my account. Farms where I am the only owner go with me; everything else cascades.
--    The app signs out right after, because existing access tokens stay valid until they expire.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'sign in to delete your account';
  end if;
  delete from public.farms f
  where exists (select 1 from public.farm_members m where m.farm_id = f.id and m.user_id = me and m.role = 'owner')
    and not exists (select 1 from public.farm_members m where m.farm_id = f.id and m.user_id <> me and m.role = 'owner');
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
