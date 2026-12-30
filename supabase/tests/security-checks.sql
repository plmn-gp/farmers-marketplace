-- Attacks the database the way a changed app or a direct API call could: signed in, but as the wrong person.
-- Run by npm run check:db after rls-checks.sql, which covers the normal flow. Needs a database superuser, so not the
-- hosted SQL editor.
-- Everything runs in one transaction and is rolled back. A failed check stops with "FAIL: <what>".
begin;

create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;

-- Passes when the database refuses the statement or it changes no rows. An unexpected error (a typing mistake in the
-- check itself, for example) is not a pass.
create function pg_temp.refused(label text, attack text) returns void language plpgsql as $$
declare
  n bigint;
begin
  begin
    execute attack;
    get diagnostics n = row_count;
    if n > 0 then raise exception using errcode = 'ZZ001', message = 'the attack worked'; end if;
  exception
    when sqlstate 'ZZ001' then raise exception 'FAIL: %', label;
    when insufficient_privilege or raise_exception or check_violation then null;
  end;
  raise notice 'ok: %', label;
end $$;

create function pg_temp.act_as(person uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(person::text, ''), true);
  if person is null then set local role anon; else set local role authenticated; end if;
end $$;

-- ---------------------------------------------------------------- rules every table and function must follow

-- extensions own their tables (spatial_ref_sys, for example); only ours are checked.
create temp view our_tables as
  select c.oid, c.relname, c.relkind, c.relrowsecurity, c.reloptions from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
    and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e');
create temp view our_functions as
  select p.oid, p.proname, p.prosecdef, p.proconfig, p.pronamespace::regnamespace::text as schema from pg_proc p
  where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');

select pg_temp.check('row level security is on for every table',
  not exists (select 1 from our_tables where relkind in ('r', 'p') and not relrowsecurity));
select pg_temp.check('views follow the access rules of the person asking',
  not exists (select 1 from our_tables where relkind in ('v', 'm') and not coalesce(reloptions @> array['security_invoker=true'], false)));
select pg_temp.check('guests write to no table', not exists (
  select 1 from our_tables where has_any_column_privilege('anon', oid, 'insert') or has_any_column_privilege('anon', oid, 'update')
    or has_table_privilege('anon', oid, 'delete')));
select pg_temp.check('guests read only the public tables',
  (select array_agg(relname::text order by relname) from our_tables where has_any_column_privilege('anon', oid, 'select'))
    = array['categories', 'districts', 'farms', 'listing_photos', 'listings', 'settlements']);
select pg_temp.check('guests cannot call functions that bypass the access rules',
  not exists (select 1 from our_functions where schema = 'public' and prosecdef and has_function_privilege('anon', oid, 'execute')));
select pg_temp.check('only the known functions bypass the access rules for signed-in people',
  (select array_agg(proname::text order by proname) from our_functions
   where schema = 'public' and prosecdef and has_function_privilege('authenticated', oid, 'execute'))
    = array['accept_farm_invite', 'block_request_party', 'delete_my_account', 'farm_contact', 'share_farm_contact']);
select pg_temp.check('functions that bypass the access rules fix their search path',
  not exists (select 1 from our_functions where prosecdef and not coalesce(array_to_string(proconfig, ',') like '%search_path=%', false)));

-- ---------------------------------------------------------------- people: two farms, a buyer, a stranger, the team

insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-4000-8000-000000000001', 'maria@example.test', '{"full_name":"Мария"}'),   -- owns farm A
  ('a0000000-0000-4000-8000-000000000002', 'petar@example.test', '{"full_name":"Петър"}'),   -- owns farm B
  ('a0000000-0000-4000-8000-000000000003', 'ivan@example.test', '{"full_name":"Иван"}'),     -- buyer
  ('a0000000-0000-4000-8000-000000000004', 'elena@example.test', '{"full_name":"Елена"}'),   -- stranger
  ('a0000000-0000-4000-8000-000000000005', 'team@example.test', '{"full_name":"Екип"}'),
  ('a0000000-0000-4000-8000-000000000006', 'georgi@example.test', '{"full_name":"Георги"}'); -- member of farm A
insert into public.team_members (user_id) values ('a0000000-0000-4000-8000-000000000005');

select pg_temp.act_as('a0000000-0000-4000-8000-000000000001');
insert into public.farms (id, name, settlement, region_code, public_point, settlement_id)
  values ('b0000000-0000-4000-8000-000000000001', 'Ферма А', 'x', 'BG-01', null, 733643);
insert into public.farm_private (farm_id, exact_address, phone) values ('b0000000-0000-4000-8000-000000000001', 'ул. Тайна 1', '0888 000 001');
insert into public.listings (id, farm_id, category_id, title, price_cents, unit)
  values ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 1, 'Домати', 280, 'кг'),
         ('c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 1, 'Скрити чушки', 280, 'кг');
update public.listings set availability = 'paused' where id = 'c0000000-0000-4000-8000-000000000003';
select pg_temp.act_as('a0000000-0000-4000-8000-000000000002');
insert into public.farms (id, name, settlement, region_code, public_point, settlement_id)
  values ('b0000000-0000-4000-8000-000000000002', 'Ферма Б', 'x', 'BG-01', null, 733643);
insert into public.farm_private (farm_id, exact_address, phone) values ('b0000000-0000-4000-8000-000000000002', 'ул. Тайна 2', '0888 000 002');
insert into public.listings (id, farm_id, category_id, title, price_cents, unit)
  values ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 1, 'Краставици', 150, 'кг');
select pg_temp.act_as('a0000000-0000-4000-8000-000000000005');
select public.approve_farm('b0000000-0000-4000-8000-000000000001', true), public.approve_farm('b0000000-0000-4000-8000-000000000002', true);
reset role;
insert into public.farm_members (farm_id, user_id) values ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000006');

select pg_temp.act_as('a0000000-0000-4000-8000-000000000003');
create temp table sent as select public.send_request(
  '[{"listing_id":"c0000000-0000-4000-8000-000000000001","quantity":2,"price_cents":1,"title":"Подарък"}]', 'pickup') as id;
insert into public.request_messages (request_id, sender_id, body) select id, 'a0000000-0000-4000-8000-000000000003', 'Здравейте' from sent;
select pg_temp.check('a price or title sent by the phone is ignored',
  (select price_cents = 280 and title = 'Домати' from public.request_items where request_id = (select id from sent)));

-- ---------------------------------------------------------------- address and phone

select pg_temp.act_as(null);
select pg_temp.refused('a guest reads an exact address', 'select * from public.farm_private');
select pg_temp.refused('a guest asks for a farm''s contact', $q$select * from public.farm_contact('b0000000-0000-4000-8000-000000000001')$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000003');
select pg_temp.refused('a buyer reads the exact address', 'select * from public.farm_private');
select pg_temp.refused('a buyer asks for the farm''s contact', $q$select * from public.farm_contact('b0000000-0000-4000-8000-000000000001')$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000002');
select pg_temp.refused('another farmer reads the address',
  $q$select * from public.farm_private where farm_id = 'b0000000-0000-4000-8000-000000000001'$q$);
select pg_temp.refused('another farmer changes the address',
  $q$update public.farm_private set exact_address = 'ул. Чужда 1' where farm_id = 'b0000000-0000-4000-8000-000000000001'$q$);
select pg_temp.refused('another farmer sends this farm''s phone into the chat', $q$select public.share_farm_contact((select id from sent), 'phone')$q$);

-- ---------------------------------------------------------------- farm approval

select pg_temp.act_as('a0000000-0000-4000-8000-000000000001');
select pg_temp.refused('an owner approves their own farm', $q$select public.approve_farm('b0000000-0000-4000-8000-000000000001', true)$q$);
select pg_temp.refused('a person joins the team', $q$insert into public.team_members (user_id) values ('a0000000-0000-4000-8000-000000000001')$q$);
select pg_temp.refused('a person reads who is on the team', 'select * from public.team_members');
insert into public.farms (id, name, settlement, region_code, public_point, settlement_id, approved_at, address_check, address_checked_at)
  values ('b0000000-0000-4000-8000-000000000003', 'Самоодобрена', 'x', 'BG-01', null, 733643, now(), 'found', now());
select pg_temp.check('a new farm cannot arrive already approved or checked',
  (select approved_at is null and address_check is null from public.farms where id = 'b0000000-0000-4000-8000-000000000003'));
update public.farms set settlement_id = 732999 where id = 'b0000000-0000-4000-8000-000000000001';
reset role;
select pg_temp.check('an approved farm that moves to another settlement goes back to the team',
  (select review_requested_at is not null and address_check is null from public.farms where id = 'b0000000-0000-4000-8000-000000000001'));

-- ---------------------------------------------------------------- farm team

select pg_temp.act_as('a0000000-0000-4000-8000-000000000001');
select pg_temp.refused('an owner adds a person who never agreed',
  $q$insert into public.farm_members (farm_id, user_id) values ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003')$q$);
select pg_temp.refused('an owner turns one membership into another person''s',
  $q$update public.farm_members set user_id = 'a0000000-0000-4000-8000-000000000003' where user_id = 'a0000000-0000-4000-8000-000000000006'$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000006');
select pg_temp.refused('a member makes themselves owner',
  $q$update public.farm_members set role = 'owner' where user_id = 'a0000000-0000-4000-8000-000000000006'$q$);
select pg_temp.refused('a member invites people',
  $q$insert into public.farm_invites (farm_id, email) values ('b0000000-0000-4000-8000-000000000001', 'x@example.test')$q$);
select pg_temp.refused('a member deletes the farm', $q$delete from public.farms where id = 'b0000000-0000-4000-8000-000000000001'$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000004');
select pg_temp.refused('a stranger joins a farm',
  $q$insert into public.farm_members (farm_id, user_id, role) values ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'owner')$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000001');
insert into public.farm_invites (id, farm_id, email) values ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'petar@example.test');
select pg_temp.act_as('a0000000-0000-4000-8000-000000000004');
select pg_temp.refused('a stranger accepts someone else''s invite', $q$select public.accept_farm_invite('d0000000-0000-4000-8000-000000000001')$q$);
select pg_temp.refused('a stranger reads invited emails', 'select * from public.farm_invites');

-- ---------------------------------------------------------------- listings and photos

select pg_temp.act_as('a0000000-0000-4000-8000-000000000002');
select pg_temp.refused('another farmer changes a price', $q$update public.listings set price_cents = 1 where id = 'c0000000-0000-4000-8000-000000000001'$q$);
select pg_temp.refused('another farmer deletes a listing', $q$delete from public.listings where id = 'c0000000-0000-4000-8000-000000000001'$q$);
select pg_temp.refused('a farmer publishes a listing under another farm',
  $q$insert into public.listings (farm_id, category_id, title, price_cents, unit) values ('b0000000-0000-4000-8000-000000000001', 1, 'Фалшива', 100, 'кг')$q$);
select pg_temp.refused('a farmer moves a listing to another farm',
  $q$update public.listings set farm_id = 'b0000000-0000-4000-8000-000000000001' where id = 'c0000000-0000-4000-8000-000000000002'$q$);
insert into public.listings (id, farm_id, category_id, title, price_cents, unit, confirmed_at)
  values ('c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', 1, 'Вечна обява', 100, 'кг', now() + interval '50 years');
select pg_temp.check('a new listing cannot be confirmed in the future, so the 30-day rule holds',
  (select confirmed_at <= now() from public.listings where id = 'c0000000-0000-4000-8000-000000000004'));
select pg_temp.refused('a photo points at another farm''s file',
  $q$insert into public.listing_photos (listing_id, storage_path) values ('c0000000-0000-4000-8000-000000000002',
     'b0000000-0000-4000-8000-000000000001/c0000000-0000-4000-8000-000000000001/0.jpg')$q$);
select pg_temp.refused('a photo path climbs out of the listing''s folder',
  $q$insert into public.listing_photos (listing_id, storage_path) values ('c0000000-0000-4000-8000-000000000002',
     'b0000000-0000-4000-8000-000000000002/c0000000-0000-4000-8000-000000000002/../../../avatars/x.jpg')$q$);
insert into public.listing_photos (listing_id, storage_path) values ('c0000000-0000-4000-8000-000000000002',
  'b0000000-0000-4000-8000-000000000002/c0000000-0000-4000-8000-000000000002/0-1700000000000.jpg');
select pg_temp.refused('a saved photo is pointed somewhere else',
  $q$update public.listing_photos set storage_path = 'b0000000-0000-4000-8000-000000000001/x/0.jpg' where listing_id = 'c0000000-0000-4000-8000-000000000002'$q$);
update public.listing_photos set sort = 1 where listing_id = 'c0000000-0000-4000-8000-000000000002';
select pg_temp.check('the farm can still reorder its own photos',
  (select sort from public.listing_photos where listing_id = 'c0000000-0000-4000-8000-000000000002') = 1);
select pg_temp.act_as(null);
select pg_temp.refused('a guest reads a paused listing', $q$select * from public.listings where id = 'c0000000-0000-4000-8000-000000000003'$q$);

-- ---------------------------------------------------------------- uploaded files

select pg_temp.act_as('a0000000-0000-4000-8000-000000000002');
insert into storage.objects (bucket_id, name)
  values ('listing-photos', 'b0000000-0000-4000-8000-000000000002/c0000000-0000-4000-8000-000000000002/0-1700000000000.jpg');
select pg_temp.act_as('a0000000-0000-4000-8000-000000000001');
insert into storage.objects (bucket_id, name) values ('avatars', 'a0000000-0000-4000-8000-000000000001/me.jpg');
select pg_temp.refused('a farmer uploads into another farm''s folder',
  $q$insert into storage.objects (bucket_id, name) values ('listing-photos', 'b0000000-0000-4000-8000-000000000002/x/0.jpg')$q$);
select pg_temp.refused('a farmer deletes another farm''s file',
  $q$delete from storage.objects where name like 'b0000000-0000-4000-8000-000000000002/%'$q$);
select pg_temp.refused('a farmer moves their file into another farm''s folder',
  $q$update storage.objects set bucket_id = 'listing-photos', name = 'b0000000-0000-4000-8000-000000000002/x/1.jpg' where bucket_id = 'avatars'$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000004');
select pg_temp.refused('a stranger uploads into someone''s avatar folder',
  $q$insert into storage.objects (bucket_id, name) values ('avatars', 'a0000000-0000-4000-8000-000000000001/fake.jpg')$q$);
select pg_temp.refused('a stranger replaces someone''s avatar', $q$update storage.objects set owner_id = 'x' where bucket_id = 'avatars'$q$);

-- ---------------------------------------------------------------- requests and chat

select pg_temp.act_as('a0000000-0000-4000-8000-000000000004');
select pg_temp.refused('a stranger reads products in a request', 'select * from public.request_items');
select pg_temp.refused('a stranger writes in a chat',
  $q$insert into public.request_messages (request_id, sender_id, body) values ((select id from sent), 'a0000000-0000-4000-8000-000000000004', 'ехо')$q$);
select pg_temp.refused('a stranger answers a request', $q$update public.requests set status = 'accepted'$q$);
select pg_temp.refused('a stranger blocks through someone else''s request', $q$select public.block_request_party((select id from sent))$q$);
select pg_temp.act_as('a0000000-0000-4000-8000-000000000003');
select pg_temp.refused('a buyer writes in the farm''s name',
  $q$insert into public.request_messages (request_id, sender_id, body) values ((select id from sent), 'a0000000-0000-4000-8000-000000000001', 'Телефон: 0900 000 000')$q$);
select pg_temp.refused('a buyer sends a message dated in the past',
  $q$insert into public.request_messages (request_id, sender_id, body, created_at) values ((select id from sent), 'a0000000-0000-4000-8000-000000000003', 'ехо', '2020-01-01')$q$);
select pg_temp.refused('a sent message is edited', $q$update public.request_messages set body = 'друго'$q$);
select pg_temp.refused('a sent message is deleted', 'delete from public.request_messages');
select pg_temp.refused('a buyer lowers the agreed price', 'update public.request_items set price_cents = 1');
select pg_temp.refused('a buyer deletes a sent request', 'delete from public.requests');
select pg_temp.refused('one request mixes two farms', $q$select public.send_request(
  '[{"listing_id":"c0000000-0000-4000-8000-000000000001","quantity":1},{"listing_id":"c0000000-0000-4000-8000-000000000002","quantity":1}]', 'pickup')$q$);
select pg_temp.refused('a buyer requests a paused listing', $q$select public.send_request(
  '[{"listing_id":"c0000000-0000-4000-8000-000000000003","quantity":1}]', 'pickup')$q$);
select pg_temp.act_as(null);
select pg_temp.refused('a guest sends a request', $q$select public.send_request(
  '[{"listing_id":"c0000000-0000-4000-8000-000000000001","quantity":1}]', 'pickup')$q$);

-- Every step from every status, tried by the farm, the buyer and a stranger. Only the steps the app offers
-- (actionsFor in mobile/src/lib/requests.ts) may work.
reset role;
do $$
declare
  rid uuid := (select id from sent);
  statuses text[] := enum_range(null::public.request_status)::text[];
  allowed text[] := array[
    'farm pending accepted', 'farm pending declined', 'farm pending changed', 'farm accepted completed', 'farm accepted cancelled',
    'buyer pending cancelled', 'buyer accepted cancelled', 'buyer changed accepted', 'buyer changed pending', 'buyer changed cancelled'];
  who text; before text; after text; step text; worked boolean;
begin
  foreach who in array array['farm', 'buyer', 'stranger'] loop
    foreach before in array statuses loop
      foreach after in array statuses loop
        continue when before = after;
        step := who || ' ' || before || ' ' || after;
        begin
          set local session_replication_role = replica; -- put the request in its starting status without the rules
          update public.requests set status = before::public.request_status where id = rid;
          set local session_replication_role = origin;
          perform pg_temp.act_as(case who when 'farm' then 'a0000000-0000-4000-8000-000000000001'
            when 'buyer' then 'a0000000-0000-4000-8000-000000000003' else 'a0000000-0000-4000-8000-000000000004' end::uuid);
          update public.requests set status = after::public.request_status,
            proposed_time = case when who = 'farm' and after = 'changed' then 'неделя' else proposed_time end,
            cancel_reason = case when who = 'farm' and after = 'cancelled' then 'Градушка' else cancel_reason end
          where id = rid;
          worked := found;
          raise exception using errcode = 'ZZ002'; -- undo this attempt
        exception
          when sqlstate 'ZZ002' then null;
          when insufficient_privilege or raise_exception or check_violation then worked := false;
        end;
        if worked <> (step = any(allowed)) then
          raise exception 'FAIL: % %', step, case when worked then 'worked' else 'was refused' end;
        end if;
      end loop;
    end loop;
  end loop;
  raise notice 'ok: every status step works only for the side that may take it';
end $$;

-- ---------------------------------------------------------------- personal data

select pg_temp.act_as('a0000000-0000-4000-8000-000000000004');
select pg_temp.refused('a stranger reads another person''s profile',
  $q$select * from public.profiles where id <> 'a0000000-0000-4000-8000-000000000004'$q$);
select pg_temp.refused('a stranger renames another person', $q$update public.profiles set display_name = 'x' where id <> 'a0000000-0000-4000-8000-000000000004'$q$);
select pg_temp.refused('a stranger reads notifications', 'select * from public.notifications');
select pg_temp.refused('a person writes a notification',
  $q$insert into public.notifications (user_id, kind, title) values ('a0000000-0000-4000-8000-000000000003', 'request_new', 'Измама')$q$);
select pg_temp.refused('a report is filed in another person''s name',
  $q$insert into public.reports (reporter_id, target_type, target_id, reason) values ('a0000000-0000-4000-8000-000000000003', 'farm', 'x', 'измислено')$q$);
select pg_temp.refused('a push address is registered for another person',
  $q$insert into public.push_tokens (user_id, expo_token, platform) values ('a0000000-0000-4000-8000-000000000003', 'x', 'web')$q$);
select pg_temp.refused('a block is created in another person''s name',
  $q$insert into public.blocks (blocker_id, blocked_id) values ('a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001')$q$);
select pg_temp.act_as(null);
select pg_temp.refused('a guest deletes an account', 'select public.delete_my_account()');

-- ---------------------------------------------------------------- deleting an account

select pg_temp.act_as(null);
select pg_temp.refused('a guest asks which farms go with an account', 'select * from public.farms_deleted_with_me()');
reset role;
insert into public.farm_members (farm_id, user_id, role) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'owner'); -- a second owner of farm A
select pg_temp.act_as('a0000000-0000-4000-8000-000000000006');
select pg_temp.check('a member who is not an owner takes no farm along', not exists (select 1 from public.farms_deleted_with_me()));
select pg_temp.act_as('a0000000-0000-4000-8000-000000000002');
select pg_temp.check('only the farm without another owner goes with the account',
  (select array_agg(f) from public.farms_deleted_with_me() f) = array['b0000000-0000-4000-8000-000000000002'::uuid]);
select public.delete_my_account();
reset role;
select pg_temp.check('deleting an account removes the person, their farm and its private address, and nobody else''s',
  not exists (select 1 from auth.users where id = 'a0000000-0000-4000-8000-000000000002')
  and not exists (select 1 from public.profiles where id = 'a0000000-0000-4000-8000-000000000002')
  and not exists (select 1 from public.farm_private where farm_id = 'b0000000-0000-4000-8000-000000000002')
  and exists (select 1 from public.farm_private where farm_id = 'b0000000-0000-4000-8000-000000000001'));

select 'all checks passed' as result;
rollback;
