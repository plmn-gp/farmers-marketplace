-- Public bucket for listing photos. Paths are "<farm_id>/<listing_id>/<file>".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "members upload listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and public.is_farm_member(((storage.foldername(name))[1])::uuid));
create policy "members replace listing photos" on storage.objects for update to authenticated
  using (bucket_id = 'listing-photos' and public.is_farm_member(((storage.foldername(name))[1])::uuid));
create policy "members delete listing photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and public.is_farm_member(((storage.foldername(name))[1])::uuid));
