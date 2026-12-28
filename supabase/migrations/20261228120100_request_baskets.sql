-- Requests hold several products from one farm (a basket is split per farm in the app),
-- keep the price agreed when sent, let the seller propose a change that only the buyer accepts,
-- and expire after 72 hours unanswered. The app never hands the exact address to buyers.

-- 1. Products in a request, with the title, unit and price copied when the request is sent.
create table public.request_items (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests on delete cascade,
  listing_id uuid references public.listings on delete set null,
  title text not null,
  unit text not null,
  price_cents integer not null check (price_cents > 0),
  quantity numeric(10, 2) not null check (quantity > 0),
  -- A proposed change: null keeps the line, 0 removes it.
  proposed_quantity numeric(10, 2) check (proposed_quantity >= 0),
  proposed_price_cents integer check (proposed_price_cents > 0),
  sort smallint not null default 0
);
create index request_items_request_idx on public.request_items (request_id, sort);
alter table public.request_items enable row level security;

-- The first product's listing stays on the request so the existing insert rule and farm lookup work.
alter table public.requests alter column quantity drop not null;
-- Deleting a listing must not delete the requests (and chats) that mention it.
alter table public.requests alter column listing_id drop not null;
alter table public.requests drop constraint requests_listing_id_fkey;
alter table public.requests add constraint requests_listing_id_fkey
  foreign key (listing_id) references public.listings on delete set null;
-- When the request started waiting on its current answer; reset when a proposal is made or declined.
alter table public.requests add column waiting_since timestamptz not null default now();
-- A seller may cancel an accepted request, but must say why; the buyer sees the reason.
alter table public.requests add column cancel_reason text check (char_length(cancel_reason) between 3 and 300);
alter table public.requests add column proposed_time text check (char_length(proposed_time) <= 120);
alter table public.requests add column reminded_at timestamptz;

-- 2. Prices and names come from the listing, never from the phone.
create function private.fill_request_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r public.requests;
  l public.listings;
begin
  select * into r from public.requests where id = new.request_id;
  select * into l from public.listings where id = new.listing_id;
  if l.id is null or l.farm_id <> r.farm_id or not public.listing_is_public(l) then
    raise exception 'product is not offered by this farm';
  end if;
  -- Only while sending: the request was created in this same transaction.
  if r.status <> 'pending' or r.buyer_id <> (select auth.uid()) or r.created_at <> now() then
    raise exception 'products are added only by the buyer while sending';
  end if;
  if new.quantity < l.min_quantity then
    raise exception 'quantity below the minimum';
  end if;
  new.title := l.title;
  new.unit := l.unit;
  new.price_cents := l.price_cents;
  new.proposed_quantity := null;
  new.proposed_price_cents := null;
  return new;
end $$;
create trigger request_items_fill before insert on public.request_items
  for each row execute function private.fill_request_item();

create policy "parties read request items" on public.request_items for select to authenticated
  using (private.is_request_party(request_id));
create policy "buyers add items to their new request" on public.request_items for insert to authenticated
  with check (exists (select 1 from public.requests r
    where r.id = request_id and r.buyer_id = (select auth.uid()) and r.status = 'pending'));
create policy "sellers propose changes" on public.request_items for update to authenticated
  using (exists (select 1 from public.requests r
    where r.id = request_id and r.status = 'pending' and private.is_farm_member(r.farm_id)))
  with check (exists (select 1 from public.requests r
    where r.id = request_id and r.status = 'pending' and private.is_farm_member(r.farm_id)));
revoke insert, update, delete on public.request_items from authenticated;
grant insert (request_id, listing_id, quantity, sort) on public.request_items to authenticated;
grant update (proposed_quantity, proposed_price_cents) on public.request_items to authenticated;
grant select on public.request_items to authenticated;

-- 3. Who may move a request where. Sellers answer; buyers cancel, or accept or decline a proposed change.
create or replace function public.guard_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  seller boolean;
  buyer boolean;
begin
  if tg_op = 'INSERT' then
    -- Requests are created only through send_request, so every request has products.
    if coalesce(current_setting('app.sending_request', true), '') <> 'on' then
      raise exception 'send requests with send_request';
    end if;
    select farm_id into new.farm_id from public.listings where id = new.listing_id;
    new.status := 'pending';
    new.proposed_time := null;
    new.reminded_at := null;
    new.waiting_since := now();
    new.cancel_reason := null;
    return new;
  end if;
  -- A deleted listing clears listing_id (on delete set null); nothing else may move a request.
  if (new.listing_id is distinct from old.listing_id and new.listing_id is not null) or new.buyer_id <> old.buyer_id or new.farm_id <> old.farm_id then
    raise exception 'request parties cannot change';
  end if;
  -- What was asked stays as sent; changes go through a proposed change.
  if new.quantity is distinct from old.quantity or new.fulfilment <> old.fulfilment
     or new.preferred_time is distinct from old.preferred_time or new.note is distinct from old.note then
    raise exception 'a sent request cannot be edited';
  end if;
  seller := private.is_farm_member(old.farm_id);
  buyer := old.buyer_id = (select auth.uid());
  -- The scheduled expiry runs without a signed-in user.
  if (select auth.uid()) is null then
    new.updated_at := now();
    return new;
  end if;
  if new.cancel_reason is distinct from old.cancel_reason and not (seller and not buyer and new.status = 'cancelled' and old.status = 'accepted') then
    raise exception 'only a seller cancelling an accepted request gives a reason';
  end if;
  if new.proposed_time is distinct from old.proposed_time and not (seller and old.status = 'pending') then
    raise exception 'only the seller proposes a time, while the request waits';
  end if;
  if new.status <> old.status then
    if seller and not buyer then
      if not ((old.status = 'pending' and new.status in ('accepted', 'declined', 'changed'))
           or (old.status = 'accepted' and new.status in ('completed', 'cancelled'))) then
        raise exception 'sellers accept, decline or propose a change while waiting, and complete or cancel accepted requests';
      end if;
      if new.status = 'cancelled' and coalesce(char_length(trim(new.cancel_reason)), 0) < 3 then
        raise exception 'a seller cancelling an accepted request must give a reason';
      end if;
      if new.status = 'changed' and not exists (
          select 1 from public.request_items i where i.request_id = old.id
            and (i.proposed_quantity is not null or i.proposed_price_cents is not null))
         and new.proposed_time is null then
        raise exception 'a proposed change needs a new quantity, price or time';
      end if;
      if new.status = 'changed' and not exists (
          select 1 from public.request_items i where i.request_id = old.id and coalesce(i.proposed_quantity, i.quantity) > 0) then
        raise exception 'a proposed change must keep at least one product; decline the request instead';
      end if;
      if new.status = 'changed' then
        new.waiting_since := now();
      end if;
      if new.status in ('accepted', 'declined') then
        update public.request_items set proposed_quantity = null, proposed_price_cents = null where request_id = old.id;
        new.proposed_time := null;
      end if;
    elsif buyer then
      if old.status = 'changed' and new.status = 'accepted' then
        -- The buyer agrees: the proposal becomes the request.
        delete from public.request_items where request_id = old.id and proposed_quantity = 0;
        update public.request_items
          set quantity = coalesce(proposed_quantity, quantity), price_cents = coalesce(proposed_price_cents, price_cents),
              proposed_quantity = null, proposed_price_cents = null
          where request_id = old.id;
        new.preferred_time := coalesce(old.proposed_time, old.preferred_time);
        new.proposed_time := null;
      elsif old.status = 'changed' and new.status = 'pending' then
        -- The buyer declines: back to waiting with what was sent.
        update public.request_items set proposed_quantity = null, proposed_price_cents = null where request_id = old.id;
        new.proposed_time := null;
        -- The seller gets a fresh 72 hours to answer.
        new.waiting_since := now();
        new.reminded_at := null;
      elsif not (old.status in ('pending', 'changed', 'accepted') and new.status = 'cancelled') then
        raise exception 'buyers cancel, or accept or decline a proposed change';
      end if;
    else
      raise exception 'not a party to this request';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- 4. Send one request with its products in one step. Runs as the caller, so every access rule applies.
create function public.send_request(items jsonb, fulfilment public.fulfilment, preferred_time text default null, note text default null)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  rid uuid;
  item jsonb;
  n smallint := 0;
begin
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then
    raise exception 'a request needs at least one product';
  end if;
  perform set_config('app.sending_request', 'on', true);
  insert into public.requests (listing_id, buyer_id, fulfilment, preferred_time, note)
  values ((items -> 0 ->> 'listing_id')::uuid, (select auth.uid()), fulfilment,
          nullif(trim(preferred_time), ''), nullif(trim(note), ''))
  returning id into rid;
  for item in select * from jsonb_array_elements(items) loop
    insert into public.request_items (request_id, listing_id, quantity, sort)
    values (rid, (item ->> 'listing_id')::uuid, (item ->> 'quantity')::numeric, n);
    n := n + 1;
  end loop;
  perform set_config('app.sending_request', 'off', true);
  return rid;
end $$;
revoke execute on function public.send_request(jsonb, public.fulfilment, text, text) from public, anon;
grant execute on function public.send_request(jsonb, public.fulfilment, text, text) to authenticated;

-- 5. Notifications follow who acted: the buyer hears from the farm and the farm from the buyer.
create or replace function private.notify_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  farm_name text;
  title text;
  to_buyer boolean;
begin
  select name into farm_name from public.farms where id = new.farm_id;
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, kind, request_id, title, body)
    select m.user_id, 'request_new', new.id, 'Нова заявка', 'Отвори я, за да видиш продуктите'
    from public.farm_members m where m.farm_id = new.farm_id;
    return new;
  end if;
  if new.status = old.status then return new; end if;
  to_buyer := (new.status in ('accepted', 'declined', 'changed', 'completed', 'expired')
    and not (old.status = 'changed' and new.status = 'accepted'))
    or (new.status = 'cancelled' and new.cancel_reason is not null);
  title := case
    when new.status = 'expired' then 'Заявката изтече без отговор'
    when old.status = 'changed' and new.status = 'accepted' then 'Купувачът прие промяната'
    when old.status = 'changed' and new.status = 'pending' then 'Купувачът отказа промяната'
    when new.status = 'cancelled' and new.cancel_reason is not null then 'Фермата отмени заявката: ' || new.cancel_reason
    when new.status = 'cancelled' then 'Купувачът отмени заявката'
    when new.status = 'accepted' then 'Заявката е приета'
    when new.status = 'declined' then 'Заявката е отказана'
    when new.status = 'changed' then 'Производителят предлага промяна'
    when new.status = 'completed' then 'Заявката е завършена'
    else 'Заявката е обновена' end;
  if to_buyer then
    insert into public.notifications (user_id, kind, request_id, title, body)
    values (new.buyer_id, 'request_status', new.id, title, coalesce(farm_name, ''));
  end if;
  if not to_buyer or new.status = 'expired' then
    insert into public.notifications (user_id, kind, request_id, title, body)
    select m.user_id, 'request_status', new.id, title, ''
    from public.farm_members m where m.farm_id = new.farm_id;
  end if;
  return new;
end $$;

-- 6. A reminder to the farm after 24 hours, expiry after 72, counted from when the request last started waiting.
create function private.remind_and_expire_requests() returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, request_id, title, body)
  select m.user_id, 'request_status', r.id, 'Заявка чака отговор', 'Изтича след 48 часа'
  from public.requests r join public.farm_members m on m.farm_id = r.farm_id
  where r.status = 'pending' and r.reminded_at is null and r.waiting_since <= now() - interval '24 hours';
  update public.requests set reminded_at = now()
  where status = 'pending' and reminded_at is null and waiting_since <= now() - interval '24 hours';
  update public.requests set status = 'expired'
  where status in ('pending', 'changed') and waiting_since <= now() - interval '72 hours';
end $$;
revoke execute on function private.remind_and_expire_requests() from public, anon, authenticated;
select cron.schedule('request-reminders-and-expiry', '*/15 * * * *', 'select private.remind_and_expire_requests()');

-- 7. The exact address is for the farm and the team only. A seller shares a meeting place in the chat.
create or replace function public.farm_contact(fid uuid)
returns table (exact_address text, lng double precision, lat double precision, phone text)
language sql stable security definer set search_path = '' as $$
  select p.exact_address,
         extensions.st_x(p.exact_point::extensions.geometry),
         extensions.st_y(p.exact_point::extensions.geometry),
         p.phone
  from public.farm_private p
  where p.farm_id = fid and private.is_farm_member(fid);
$$;

alter publication supabase_realtime add table public.request_items;
