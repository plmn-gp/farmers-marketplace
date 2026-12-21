-- Live request chat, and a notification inbox that a push-sending Edge Function will read later.

-- 1. Realtime: the app subscribes to new messages and status changes. RLS still decides who receives what.
alter publication supabase_realtime add table public.request_messages, public.requests;

-- 2. Notifications. Rows are created only by triggers; users read and mark their own as read.
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('request_new', 'request_status', 'message_new', 'listing_stale')),
  request_id uuid references public.requests on delete cascade,
  listing_id uuid references public.listings on delete cascade,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  sent_at timestamptz -- set by the push sender once delivered to Expo
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unsent_idx on public.notifications (created_at) where sent_at is null;

alter table public.notifications enable row level security;
create policy "own notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "mark own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
alter publication supabase_realtime add table public.notifications;

-- Request created or its status changed: tell the other side.
create function private.notify_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  listing_title text;
begin
  select title into listing_title from public.listings where id = new.listing_id;
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, kind, request_id, title, body)
    select m.user_id, 'request_new', new.id, 'Нова заявка', listing_title || ', ' || new.quantity::text
    from public.farm_members m where m.farm_id = new.farm_id;
  elsif new.status <> old.status then
    if new.status = 'cancelled' then
      insert into public.notifications (user_id, kind, request_id, title, body)
      select m.user_id, 'request_status', new.id, 'Купувачът отмени заявката', listing_title
      from public.farm_members m where m.farm_id = new.farm_id;
    else
      insert into public.notifications (user_id, kind, request_id, title, body)
      values (new.buyer_id, 'request_status', new.id,
        case new.status
          when 'accepted' then 'Заявката е приета'
          when 'declined' then 'Заявката е отказана'
          when 'changed' then 'Производителят предлага промяна'
          when 'completed' then 'Заявката е завършена'
          else 'Заявката е обновена'
        end,
        listing_title);
    end if;
  end if;
  return new;
end $$;
create trigger requests_notify after insert or update of status on public.requests
  for each row execute function private.notify_request();

-- New message: tell the other side (the buyer, or the farm's members), never the sender.
create function private.notify_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r public.requests;
begin
  select * into r from public.requests where id = new.request_id;
  insert into public.notifications (user_id, kind, request_id, title, body)
  select parties.u, 'message_new', r.id, 'Ново съобщение', left(new.body, 140)
  from (
    select r.buyer_id as u
    union
    select m.user_id from public.farm_members m where m.farm_id = r.farm_id
  ) parties
  where parties.u <> new.sender_id;
  return new;
end $$;
create trigger request_messages_notify after insert on public.request_messages
  for each row execute function private.notify_message();

-- 3. Daily reminder for listings about to drop out of public view (confirmed 25 days ago).
create extension if not exists pg_cron;

create function private.queue_stale_listing_reminders() returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, listing_id, title, body)
  select m.user_id, 'listing_stale', l.id, 'Потвърди обявата си', l.title || ' ще се скрие след 5 дни'
  from public.listings l
  join public.farm_members m on m.farm_id = l.farm_id
  where l.availability <> 'paused'
    and l.confirmed_at <= now() - interval '25 days'
    and l.confirmed_at > now() - interval '26 days';
$$;

select cron.schedule('stale-listing-reminders', '0 7 * * *', 'select private.queue_stale_listing_reminders()');

revoke execute on function private.notify_request(), private.notify_message(),
  private.queue_stale_listing_reminders() from public, anon, authenticated;
