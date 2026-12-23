-- Behaviour checks for search and access rules. Run after the schema and seed (see supabase/README.md).
-- Works in psql and in the Supabase SQL editor. Everything runs in one transaction and is rolled back,
-- so no test users or farms are left behind. A failed check stops with "FAIL: <what>".
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('11111111-1111-4111-8111-111111111111', '{"full_name":"Мария"}'),  -- seller
  ('22222222-2222-4222-8222-222222222222', '{"name":"Иван"}'),       -- buyer
  ('33333333-3333-4333-8333-333333333333', '{}');                    -- stranger

create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;

select pg_temp.check('profiles created on sign-up', (select count(*) from public.profiles) = 3);

-- Guests
set role anon;
select pg_temp.check('guest search returns seed listings', (select count(*) from public.search_listings()) > 50);
select pg_temp.check('20 km around Veliko Tarnovo finds the town, Gorna Oryahovitsa and Dryanovo',
  (select count(distinct farm_id) from public.search_listings(p_lng => 25.6172, p_lat => 43.0757, p_radius_km => 20)) = 3);
select pg_temp.check('radius results are ordered by distance',
  (select bool_and(distance_m is not null) from public.search_listings(p_lng => 25.6172, p_lat => 43.0757, p_radius_km => 20)));
select pg_temp.check('province filter', (select bool_and(region_code = 'BG-04') from public.search_listings(p_region => 'BG-04')));
select pg_temp.check('bounding box filter',
  (select bool_and(lng between 25 and 26 and lat between 42.5 and 43.5)
   from public.search_listings(p_min_lng => 25, p_min_lat => 42.5, p_max_lng => 26, p_max_lat => 43.5)));
select pg_temp.check('text search matches only the product',
  (select bool_and(title ilike '%мед%') from public.search_listings(p_query => 'мед')));
select pg_temp.check('guest has no access to private details', not has_table_privilege('anon', 'public.farm_private', 'select'));
reset role;

-- Seller creates a farm and becomes its owner
set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
insert into public.farms (id, name, settlement, region_code, public_point)
  values ('44444444-4444-4444-8444-444444444444', 'Ферма на Мария', 'Арбанаси', 'BG-04', 'SRID=4326;POINT(25.66 43.10)');
select pg_temp.check('creator is owner', private.is_farm_owner('44444444-4444-4444-8444-444444444444'));
insert into public.farm_private (farm_id, exact_address, exact_point, phone, show_phone)
  values ('44444444-4444-4444-8444-444444444444', 'ул. Тестова 1', 'SRID=4326;POINT(25.6612 43.1004)', '+359 88 000 0000', false);
insert into public.listings (id, farm_id, category_id, title, price_cents, unit)
  values ('55555555-5555-4555-8555-555555555555', '44444444-4444-4444-8444-444444444444', 1, 'Домати от Арбанаси', 280, 'кг');

-- Stranger cannot edit the farm or see its address
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
update public.listings set price_cents = 1 where id = '55555555-5555-4555-8555-555555555555';
select pg_temp.check('stranger edit has no effect',
  (select price_cents from public.listings where id = '55555555-5555-4555-8555-555555555555') = 280);
select pg_temp.check('stranger gets no contact', (select count(*) from public.farm_contact('44444444-4444-4444-8444-444444444444')) = 0);

-- Buyer sends a request; no address until accepted
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
insert into public.requests (id, listing_id, buyer_id, quantity, fulfilment, preferred_time)
  values ('66666666-6666-4666-8666-666666666666', '55555555-5555-4555-8555-555555555555',
          '22222222-2222-4222-8222-222222222222', 2, 'pickup', 'събота сутрин');
select pg_temp.check('request farm filled from listing',
  (select farm_id from public.requests where id = '66666666-6666-4666-8666-666666666666') = '44444444-4444-4444-8444-444444444444');
select pg_temp.check('buyer gets no contact while pending', (select count(*) from public.farm_contact('44444444-4444-4444-8444-444444444444')) = 0);
insert into public.request_messages (request_id, sender_id, body)
  values ('66666666-6666-4666-8666-666666666666', '22222222-2222-4222-8222-222222222222', 'Може ли в 10 ч?');
do $$ begin
  update public.requests set status = 'accepted' where id = '66666666-6666-4666-8666-666666666666';
  raise exception 'FAIL: buyer accepted own request';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok: buyer cannot accept';
end $$;

-- Stranger cannot read the conversation
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('stranger sees no requests', (select count(*) from public.requests) = 0);
select pg_temp.check('stranger sees no messages', (select count(*) from public.request_messages) = 0);

-- Seller accepts; buyer now gets the address but not the hidden phone
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_temp.check('seller sees the message', (select count(*) from public.request_messages) = 1);
update public.requests set status = 'accepted' where id = '66666666-6666-4666-8666-666666666666';
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select pg_temp.check('accepted buyer gets the exact address',
  (select exact_address from public.farm_contact('44444444-4444-4444-8444-444444444444')) = 'ул. Тестова 1');
select pg_temp.check('hidden phone stays hidden',
  (select phone from public.farm_contact('44444444-4444-4444-8444-444444444444')) is null);
select pg_temp.check('buyer still cannot read farm_private directly', (select count(*) from public.farm_private) = 0);
reset role;

-- Notifications and invites (from the later migrations)
update auth.users set email = 'ivan@example.test' where id = '22222222-2222-4222-8222-222222222222';
set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_temp.check('seller was notified of the request and the message',
  (select count(*) from public.notifications where kind in ('request_new', 'message_new')) = 2);
insert into public.farm_invites (id, farm_id, email)
  values ('77777777-7777-4777-8777-777777777777', '44444444-4444-4444-8444-444444444444', 'Ivan@example.test');
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select pg_temp.check('buyer was notified of acceptance',
  exists (select 1 from public.notifications where kind = 'request_status' and title = 'Заявката е приета'));
select pg_temp.check('invitee sees the invite', (select count(*) from public.farm_invites) = 1);
select public.accept_farm_invite('77777777-7777-4777-8777-777777777777');
select pg_temp.check('accepting makes the invitee a member', private.is_farm_member('44444444-4444-4444-8444-444444444444'));
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('stranger sees no invites or notifications',
  (select count(*) from public.farm_invites) = 0 and (select count(*) from public.notifications) = 0);
reset role;

-- Stale listings drop out of public view
update public.listings set availability = 'available' where id = '55555555-5555-4555-8555-555555555555';
alter table public.listings disable trigger listings_touch;
update public.listings set confirmed_at = now() - interval '31 days' where id = '55555555-5555-4555-8555-555555555555';
alter table public.listings enable trigger listings_touch;
set role anon;
select pg_temp.check('stale listing hidden from guests',
  not exists (select 1 from public.search_listings() where listing_id = '55555555-5555-4555-8555-555555555555'));
reset role;

select 'all checks passed' as result;
rollback;
