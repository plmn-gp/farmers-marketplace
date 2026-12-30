-- Deleting an account also deletes its uploaded photos. The delete-account function removes the files, because SQL
-- cannot reach them, and asks here which farms go with the person, so both use the same rule.

-- Farms where the caller is the only owner. Runs with the caller's rights: they see the members of their own farms.
create function public.farms_deleted_with_me() returns setof uuid
language sql stable security invoker set search_path = '' as $$
  select mine.farm_id from public.farm_members mine
  where mine.user_id = (select auth.uid()) and mine.role = 'owner'
    and not exists (select 1 from public.farm_members other
      where other.farm_id = mine.farm_id and other.user_id <> mine.user_id and other.role = 'owner');
$$;
revoke execute on function public.farms_deleted_with_me() from public, anon;
grant execute on function public.farms_deleted_with_me() to authenticated;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'sign in to delete your account';
  end if;
  delete from public.farms where id in (select public.farms_deleted_with_me());
  delete from auth.users where id = me;
end $$;
