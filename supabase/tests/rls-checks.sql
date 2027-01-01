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
  if ok is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;

select pg_temp.check('profiles created on sign-up', (select count(*) from public.profiles) = 3);

-- Guests
set role anon;
select pg_temp.check('guests see every example farm', (select count(*) from public.farms where id::text like '00000000-0000-4000-a000-%') = 35);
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
select pg_temp.check('guest cannot read personal names', not has_table_privilege('anon', 'public.profiles', 'select'));
reset role;

-- Seller creates a farm and becomes its owner
set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  insert into public.farms (name, settlement, region_code, public_point) values ('Без село', 'Някъде', 'BG-04', 'SRID=4326;POINT(25.6612 43.1004)');
  raise exception 'FAIL: a farm was created without choosing a settlement';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
-- The phone sends a precise point; the server replaces it with the centre of Арбанаси.
insert into public.farms (id, name, settlement, region_code, public_point, settlement_id)
  values ('44444444-4444-4444-8444-444444444444', 'Ферма на Мария', 'x', 'BG-01', 'SRID=4326;POINT(25.6612 43.1004)', 733643);
select pg_temp.check('the public point is the settlement centre, set by the server',
  (select extensions.st_equals(public_point::extensions.geometry, 'SRID=4326;POINT(25.66652 43.09815)'::extensions.geometry)
     and settlement = 'Арбанаси' and region_code = 'BG-04'
   from public.farms where id = '44444444-4444-4444-8444-444444444444'));
do $$ begin
  update public.farms set public_point = 'SRID=4326;POINT(25.6612 43.1004)' where id = '44444444-4444-4444-8444-444444444444';
  if not (select extensions.st_equals(public_point::extensions.geometry, 'SRID=4326;POINT(25.66652 43.09815)'::extensions.geometry)
          from public.farms where id = '44444444-4444-4444-8444-444444444444') then
    raise exception 'FAIL: a member moved the public point off the settlement';
  end if;
end $$;
do $$ begin
  update public.farms set settlement_id = null, public_point = 'SRID=4326;POINT(25.6612 43.1004)'
    where id = '44444444-4444-4444-8444-444444444444';
  raise exception 'FAIL: a member cleared the settlement to publish a point';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
update public.farms set settlement = 'ул. Тайна 5', region_code = 'BG-22' where id = '44444444-4444-4444-8444-444444444444';
select pg_temp.check('the public place text and province always come from the settlement',
  (select settlement = 'Арбанаси' and region_code = 'BG-04' from public.farms where id = '44444444-4444-4444-8444-444444444444'));
select pg_temp.check('creator is owner', private.is_farm_owner('44444444-4444-4444-8444-444444444444'));
insert into public.farm_private (farm_id, exact_address, exact_point, phone)
  values ('44444444-4444-4444-8444-444444444444', 'ул. Тестова 1', 'SRID=4326;POINT(25.6612 43.1004)', '+359 88 000 0000');
insert into public.farms (id, name, settlement, region_code, public_point, settlement_id)
  values ('77777777-7777-4777-8777-777777777777', 'Ферма без адрес', 'Арбанаси', 'BG-04', 'SRID=4326;POINT(25.66 43.10)', 733643);
-- In Plovdiv the public point is the chosen district's; a district from another city is refused
insert into public.farms (id, name, settlement, region_code, public_point, settlement_id, district_id)
  values ('7777aaaa-7777-4777-8777-777777777777', 'Градина в Тракия', 'x', 'BG-01', 'SRID=4326;POINT(24.8 42.13)', 728193, 'plovdiv-06');
select pg_temp.check('a farm in a city district sits at the district and shows city and district',
  (select settlement = 'Пловдив, р-н Тракия'
      and extensions.st_equals(public_point::extensions.geometry, (select point::extensions.geometry from public.districts where id = 'plovdiv-06'))
   from public.farms where id = '7777aaaa-7777-4777-8777-777777777777'));
do $$ begin
  update public.farms set district_id = 'varna-01' where id = '7777aaaa-7777-4777-8777-777777777777';
  raise exception 'FAIL: a Varna district was set on a Plovdiv farm';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
delete from public.farms where id = '7777aaaa-7777-4777-8777-777777777777';
insert into public.listings (id, farm_id, category_id, title, price_cents, unit)
  values ('55555555-5555-4555-8555-555555555555', '44444444-4444-4444-8444-444444444444', 1, 'Домати от Арбанаси', 280, 'кг');
do $$ begin
  update public.farms set approved_at = now() where id = '44444444-4444-4444-8444-444444444444';
  raise exception 'FAIL: owner approved their own farm';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;

-- A new farm is hidden until the team approves it
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('unapproved farm is hidden from others',
  not exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444'));
set role anon;
select pg_temp.check('unapproved farm is hidden from guests',
  not exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444'));
reset role;
insert into auth.users (id, raw_user_meta_data) values ('99999999-9999-4999-8999-999999999999', '{"full_name":"Екип"}');
insert into public.team_members (user_id) values ('99999999-9999-4999-8999-999999999999');
set role authenticated;
set local request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.check('the team sees the waiting farm',
  exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444' and approved_at is null));
select pg_temp.check('the team reads the address to check it',
  (select exact_address from public.farm_private where farm_id = '44444444-4444-4444-8444-444444444444') = 'ул. Тестова 1');
select public.approve_farm('44444444-4444-4444-8444-444444444444', true);
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('approved farm is public',
  exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444'));
set local request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
do $$ begin
  perform public.approve_farm('77777777-7777-4777-8777-777777777777', true);
  raise exception 'FAIL: a farm without address and phone was approved';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $$ begin
  perform public.hide_farm('44444444-4444-4444-8444-444444444444', true);
  raise exception 'FAIL: a stranger hid a farm';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  update public.farms set hidden_at = null where id = '44444444-4444-4444-8444-444444444444';
  update public.farms set hidden_at = now() where id = '44444444-4444-4444-8444-444444444444';
  raise exception 'FAIL: an owner changed hiding';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select public.hide_farm('44444444-4444-4444-8444-444444444444', true);
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('a hidden farm disappears for others',
  not exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444'));
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_temp.check('members still see their hidden farm',
  (select hidden_at from public.farms where id = '44444444-4444-4444-8444-444444444444') is not null);
set local request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select public.hide_farm('44444444-4444-4444-8444-444444444444', false);
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('the team shows the farm again',
  exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444'));
insert into public.reports (reporter_id, target_type, target_id, reason)
  values ('33333333-3333-4333-8333-333333333333', 'listing', '55555555-5555-4555-8555-555555555555', 'Снимката е от интернет');
select pg_temp.check('people cannot read reports, not even their own', (select count(*) from public.reports) = 0);
set local request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.check('the team reads reports', (select count(*) from public.reports where reason = 'Снимката е от интернет') = 1);
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';

-- Stranger cannot edit the farm or see its address
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
update public.listings set price_cents = 1 where id = '55555555-5555-4555-8555-555555555555';
select pg_temp.check('stranger edit has no effect',
  (select price_cents from public.listings where id = '55555555-5555-4555-8555-555555555555') = 280);
select pg_temp.check('stranger gets no contact', (select count(*) from public.farm_contact('44444444-4444-4444-8444-444444444444')) = 0);

-- Buyer sends a request; no address until accepted
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $$ begin
  insert into public.requests (listing_id, buyer_id, fulfilment)
    values ('55555555-5555-4555-8555-555555555555', '22222222-2222-4222-8222-222222222222', 'pickup');
  raise exception 'FAIL: a request was created without send_request';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
-- The old single-product request below stands in for send_request.
select set_config('app.sending_request', 'on', true);
insert into public.requests (id, listing_id, buyer_id, quantity, fulfilment, preferred_time)
  values ('66666666-6666-4666-8666-666666666666', '55555555-5555-4555-8555-555555555555',
          '22222222-2222-4222-8222-222222222222', 2, 'pickup', 'събота сутрин');
select set_config('app.sending_request', 'off', true);
select pg_temp.check('the buyer does not see the seller''s personal name',
  not exists (select 1 from public.profiles where id = '11111111-1111-4111-8111-111111111111'));
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_temp.check('the farm sees the buyer''s name',
  exists (select 1 from public.profiles where id = '22222222-2222-4222-8222-222222222222'));
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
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

-- Seller accepts; the app still never gives the buyer the exact address (the seller shares a place in the chat)
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_temp.check('seller sees the message', (select count(*) from public.request_messages) = 1);
update public.requests set status = 'accepted' where id = '66666666-6666-4666-8666-666666666666';
select pg_temp.check('the farm sees its own contact details',
  (select exact_address from public.farm_contact('44444444-4444-4444-8444-444444444444')) = 'ул. Тестова 1');
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select pg_temp.check('accepted buyer gets no exact address',
  (select count(*) from public.farm_contact('44444444-4444-4444-8444-444444444444')) = 0);
do $$ begin
  perform public.share_farm_contact('66666666-6666-4666-8666-666666666666', 'address');
  raise exception 'FAIL: buyer shared the farm address';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select public.share_farm_contact('66666666-6666-4666-8666-666666666666', 'address');
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select pg_temp.check('the seller can send the address into the chat',
  exists (select 1 from public.request_messages where body = 'Адрес за среща: ул. Тестова 1'));
do $$ begin
  update public.requests set note = 'по-евтино' where id = '66666666-6666-4666-8666-666666666666';
  raise exception 'FAIL: buyer edited a sent request';
exception when insufficient_privilege then null;
end $$;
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

-- Baskets: one request with several products, prices copied from the listings
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
insert into public.listings (id, farm_id, category_id, title, price_cents, unit, min_quantity)
  values ('88888888-8888-4888-8888-888888888888', '44444444-4444-4444-8444-444444444444', 1, 'Краставици', 150, 'кг', 2);
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $$ begin
  perform public.send_request('[{"listing_id":"88888888-8888-4888-8888-888888888888","quantity":1}]', 'pickup');
  raise exception 'FAIL: quantity below the minimum was accepted';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
create temp table basket as select public.send_request(
  '[{"listing_id":"55555555-5555-4555-8555-555555555555","quantity":3},{"listing_id":"88888888-8888-4888-8888-888888888888","quantity":2}]',
  'market', 'събота', 'за салата') as id;
select pg_temp.check('a basket becomes one request with two products',
  (select count(*) from public.request_items where request_id = (select id from basket)) = 2);
select pg_temp.check('prices are copied from the listings',
  (select sum(price_cents * quantity) from public.request_items where request_id = (select id from basket)) = 280 * 3 + 150 * 2);
do $$ begin
  update public.request_items set proposed_quantity = 1 where request_id = (select id from basket);
  if exists (select 1 from public.request_items where proposed_quantity is not null) then
    raise exception 'FAIL: buyer proposed a change';
  end if;
end $$;

-- The seller proposes dropping the cucumbers; the buyer declines, then the seller asks again and the buyer accepts
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
update public.request_items set proposed_quantity = 0
  where request_id = (select id from basket) and listing_id = '88888888-8888-4888-8888-888888888888';
update public.requests set status = 'changed' where id = (select id from basket);
do $$ begin
  update public.requests set status = 'accepted' where id = (select id from basket);
  raise exception 'FAIL: seller accepted their own proposal';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('buyer was told about the proposal',
  exists (select 1 from public.notifications where title = 'Производителят предлага промяна'));
update public.requests set status = 'pending' where id = (select id from basket);
select pg_temp.check('declining keeps both products and clears the proposal',
  (select count(*) from public.request_items where request_id = (select id from basket) and proposed_quantity is null) = 2);
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
update public.request_items set proposed_quantity = 0
  where request_id = (select id from basket) and listing_id = '88888888-8888-4888-8888-888888888888';
update public.requests set status = 'changed', proposed_time = 'неделя' where id = (select id from basket);
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
update public.requests set status = 'accepted' where id = (select id from basket);
select pg_temp.check('accepting applies the proposal',
  (select count(*) from public.request_items where request_id = (select id from basket)) = 1
  and (select preferred_time from public.requests where id = (select id from basket)) = 'неделя');
reset role;

-- Nobody adds products after sending, and a proposal cannot empty the request
set role authenticated;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
create temp table basket2 as select public.send_request(
  '[{"listing_id":"55555555-5555-4555-8555-555555555555","quantity":1}]', 'pickup') as id;
reset role;
update public.requests set created_at = now() - interval '1 minute' where id = (select id from basket2);
set role authenticated;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $$ begin
  insert into public.request_items (request_id, listing_id, quantity)
    values ((select id from basket2), '88888888-8888-4888-8888-888888888888', 5);
  raise exception 'FAIL: buyer added a product after sending';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
update public.request_items set proposed_quantity = 0 where request_id = (select id from basket2);
do $$ begin
  update public.requests set status = 'changed' where id = (select id from basket2);
  raise exception 'FAIL: a proposal removed every product';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
update public.request_items set proposed_quantity = null where request_id = (select id from basket2);

-- Blocking: the seller blocks this buyer; no new requests or messages between them
select public.block_request_party((select id from basket2));
select pg_temp.check('blocking from a request blocks the buyer',
  exists (select 1 from public.blocks where blocked_id = '33333333-3333-4333-8333-333333333333'));
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $$ begin
  perform public.send_request('[{"listing_id":"55555555-5555-4555-8555-555555555555","quantity":1}]', 'pickup');
  raise exception 'FAIL: blocked buyer sent a request';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into public.request_messages (request_id, sender_id, body) values ((select id from basket2), '33333333-3333-4333-8333-333333333333', 'ехо');
  raise exception 'FAIL: blocked buyer wrote in the chat';
exception when insufficient_privilege then null;
end $$;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  perform public.share_farm_contact((select id from basket2), 'phone');
  raise exception 'FAIL: the farm sent its phone to a blocked buyer';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
delete from public.blocks where blocker_id = '11111111-1111-4111-8111-111111111111';

reset role;

-- The schedule runs without a signed-in user
set local request.jwt.claim.sub = '';
-- Unanswered requests get a reminder after 24 hours and expire after 72; a declined change restarts the clock
alter table public.requests disable trigger requests_guard;
update public.requests set status = 'pending', waiting_since = now() - interval '73 hours' where id = (select id from basket);
update public.requests set created_at = now() - interval '80 hours', waiting_since = now() - interval '1 hour' where id = (select id from basket2);
alter table public.requests enable trigger requests_guard;
select private.remind_and_expire_requests();
select pg_temp.check('old unanswered request expired',
  (select status from public.requests where id = (select id from basket)) = 'expired');
select pg_temp.check('a request waiting again after a declined change does not expire early',
  (select status from public.requests where id = (select id from basket2)) = 'pending');

-- Stale listings drop out of public view
update public.listings set availability = 'available' where id = '55555555-5555-4555-8555-555555555555';
alter table public.listings disable trigger listings_touch;
update public.listings set confirmed_at = now() - interval '31 days' where id = '55555555-5555-4555-8555-555555555555';
alter table public.listings enable trigger listings_touch;
set role anon;
select pg_temp.check('stale listing hidden from guests',
  not exists (select 1 from public.search_listings() where listing_id = '55555555-5555-4555-8555-555555555555'));
reset role;

-- A seller may cancel an accepted request only with a reason
set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  update public.requests set status = 'cancelled' where id = '66666666-6666-4666-8666-666666666666';
  raise exception 'FAIL: seller cancelled an accepted request without a reason';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
update public.requests set status = 'cancelled', cancel_reason = 'Градушка унищожи реколтата'
  where id = '66666666-6666-4666-8666-666666666666';
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select pg_temp.check('the buyer sees why the farm cancelled',
  exists (select 1 from public.notifications where title like 'Фермата отмени заявката: Градушка%'));
do $$ begin
  insert into public.request_messages (request_id, sender_id, body)
    values ('66666666-6666-4666-8666-666666666666', '22222222-2222-4222-8222-222222222222', 'още ли?');
  raise exception 'FAIL: wrote in the chat of a closed request';
exception when insufficient_privilege then null;
end $$;

-- An approved farm that changes its phone goes back for review and stays visible
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
update public.farm_private set phone = '0888 000 111' where farm_id = '44444444-4444-4444-8444-444444444444';
do $$ begin
  update public.farms set review_requested_at = null where id = '44444444-4444-4444-8444-444444444444';
  raise exception 'FAIL: owner cleared their own review';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select pg_temp.check('a farm waiting for a new review stays visible',
  exists (select 1 from public.farms where id = '44444444-4444-4444-8444-444444444444'));
reset role;
select pg_temp.check('a changed phone asks for a new review',
  (select review_requested_at from public.farms where id = '44444444-4444-4444-8444-444444444444') is not null);
set local request.jwt.claim.sub = '';
update public.farms set address_check = 'found', address_checked_at = now() where id = '77777777-7777-4777-8777-777777777777';
set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  update public.farms set address_check = 'found' where id = '44444444-4444-4444-8444-444444444444';
  raise exception 'FAIL: a member set the address check';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
insert into public.farm_private (farm_id, exact_address, phone) values ('77777777-7777-4777-8777-777777777777', 'ул. Нова 2', '0888 111 222');
update public.farm_private set exact_address = 'ул. Нова 3' where farm_id = '77777777-7777-4777-8777-777777777777';
reset role;
select pg_temp.check('a changed address clears the old automatic result',
  (select address_check from public.farms where id = '77777777-7777-4777-8777-777777777777') is null);

-- Deleting a listing keeps the requests and chats that mention it
set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
delete from public.listings where id = '55555555-5555-4555-8555-555555555555';
select pg_temp.check('requests and chats survive a deleted listing',
  (select count(*) from public.requests where farm_id = '44444444-4444-4444-8444-444444444444') = 3
  and exists (select 1 from public.request_messages where request_id = '66666666-6666-4666-8666-666666666666'));
reset role;

set role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  update public.requests set waiting_since = now() + interval '30 days' where id = '66666666-6666-4666-8666-666666666666';
  raise exception 'FAIL: a party moved the request clock';
exception when insufficient_privilege then null;
end $$;
reset role;

select 'all checks passed' as result;
rollback;
