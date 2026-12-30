-- Districts (райони) of the three cities that have official ones: Sofia (24), Plovdiv (6) and Varna (5). Spec story 58.
-- Dimitar chose official districts only (option A, 28 December 2026); farms elsewhere sit at the settlement centre.
-- Sources: Sofia from GeoNames ADM3 (CC BY 4.0), codes as in ЕКАТТЕ 68134-xx; Plovdiv and Varna from the
-- OpenStreetMap district boundaries' label points via Nominatim (© OpenStreetMap contributors, ODbL).

create table public.districts (
  id text primary key,
  settlement_id integer not null references public.settlements,
  name text not null,
  point extensions.geography(Point, 4326) not null,
  source text not null
);
alter table public.districts enable row level security;
create policy "districts are public" on public.districts for select using (true);
revoke all on public.districts from anon, authenticated;
grant select on public.districts to anon, authenticated;

insert into public.districts (id, settlement_id, name, point, source) values
('68134-22', 727011, 'Кремиковци', 'SRID=4326;POINT(23.53333 42.8)', 'GeoNames 729946'),
('68134-14', 727011, 'Искър', 'SRID=4326;POINT(23.42917 42.67444)', 'GeoNames 730870'),
('68134-24', 727011, 'Банкя', 'SRID=4326;POINT(23.15 42.71667)', 'GeoNames 733466'),
('68134-19', 727011, 'Люлин', 'SRID=4326;POINT(23.25 42.73333)', 'GeoNames 864578'),
('68134-12', 727011, 'Илинден', 'SRID=4326;POINT(23.3 42.71667)', 'GeoNames 864579'),
('68134-11', 727011, 'Красна Поляна', 'SRID=4326;POINT(23.25009 42.69987)', 'GeoNames 864580'),
('68134-18', 727011, 'Овча Купел', 'SRID=4326;POINT(23.21667 42.68333)', 'GeoNames 864581'),
('68134-17', 727011, 'Витоша', 'SRID=4326;POINT(23.28333 42.61667)', 'GeoNames 864582'),
('68134-02', 727011, 'Красно Село', 'SRID=4326;POINT(23.3 42.68333)', 'GeoNames 864583'),
('68134-10', 727011, 'Триадица', 'SRID=4326;POINT(23.31667 42.66667)', 'GeoNames 864584'),
('68134-09', 727011, 'Лозенец', 'SRID=4326;POINT(23.33333 42.66667)', 'GeoNames 864585'),
('68134-16', 727011, 'Студентски', 'SRID=4326;POINT(23.36667 42.65)', 'GeoNames 864586'),
('68134-08', 727011, 'Изгрев', 'SRID=4326;POINT(23.35917 42.67639)', 'GeoNames 864587'),
('68134-01', 727011, 'Средец', 'SRID=4326;POINT(23.34556 42.69167)', 'GeoNames 864588'),
('68134-04', 727011, 'Оборище', 'SRID=4326;POINT(23.34861 42.70444)', 'GeoNames 864589'),
('68134-03', 727011, 'Възраждане', 'SRID=4326;POINT(23.33028 42.70694)', 'GeoNames 864590'),
('68134-15', 727011, 'Младост', 'SRID=4326;POINT(23.38333 42.65)', 'GeoNames 864591'),
('68134-23', 727011, 'Панчарево', 'SRID=4326;POINT(23.51667 42.55)', 'GeoNames 864592'),
('68134-07', 727011, 'Слатина', 'SRID=4326;POINT(23.38333 42.69056)', 'GeoNames 864593'),
('68134-06', 727011, 'Подуене', 'SRID=4326;POINT(23.37444 42.71278)', 'GeoNames 864594'),
('68134-05', 727011, 'Сердика', 'SRID=4326;POINT(23.35 42.73333)', 'GeoNames 864595'),
('68134-13', 727011, 'Надежда', 'SRID=4326;POINT(23.31861 42.74667)', 'GeoNames 864596'),
('68134-20', 727011, 'Връбница', 'SRID=4326;POINT(23.27583 42.7575)', 'GeoNames 864597'),
('68134-21', 727011, 'Нови Искър', 'SRID=4326;POINT(23.34265 42.79811)', 'GeoNames 864598'),
('plovdiv-01', 728193, 'Централен', 'SRID=4326;POINT(24.74479 42.142)', 'OSM relation 7289744'),
('plovdiv-02', 728193, 'Източен', 'SRID=4326;POINT(24.78531 42.15077)', 'OSM relation 7289748'),
('plovdiv-03', 728193, 'Западен', 'SRID=4326;POINT(24.68476 42.12216)', 'OSM relation 7289746'),
('plovdiv-04', 728193, 'Северен', 'SRID=4326;POINT(24.74196 42.16951)', 'OSM relation 7289747'),
('plovdiv-05', 728193, 'Южен', 'SRID=4326;POINT(24.74764 42.12667)', 'OSM relation 7289743'),
('plovdiv-06', 728193, 'Тракия', 'SRID=4326;POINT(24.79177 42.13561)', 'OSM relation 7289745'),
('varna-01', 726050, 'Одесос', 'SRID=4326;POINT(27.90781 43.2029)', 'OSM relation 16951188'),
('varna-02', 726050, 'Приморски', 'SRID=4326;POINT(27.99723 43.25668)', 'OSM relation 16951189'),
('varna-03', 726050, 'Младост', 'SRID=4326;POINT(27.88669 43.22402)', 'OSM relation 16951190'),
('varna-04', 726050, 'Аспарухово', 'SRID=4326;POINT(27.89774 43.15522)', 'OSM relation 16951215'),
('varna-05', 726050, 'Владислав Варненчик', 'SRID=4326;POINT(27.85335 43.23751)', 'OSM relation 16951200');

alter table public.farms add column district_id text references public.districts;

-- The public point is the district's when one is chosen, otherwise the settlement centre. Buyers see "Град, р-н Район".
create or replace function private.farm_public_point() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s public.settlements;
  d public.districts;
begin
  if new.settlement_id is null then
    if tg_op = 'INSERT' and (select auth.uid()) is not null then
      raise exception 'choose the settlement from the list';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.settlement_id is not distinct from old.settlement_id
     and new.district_id is not distinct from old.district_id
     and new.public_point is not distinct from old.public_point then
    return new;
  end if;
  select * into s from public.settlements where id = new.settlement_id;
  if new.district_id is not null then
    select * into d from public.districts where id = new.district_id;
    if d.settlement_id <> s.id then raise exception 'the district is not in this settlement'; end if;
  end if;
  new.public_point := coalesce(d.point, s.point);
  new.settlement := case when d.id is null then s.name else s.name || ', р-н ' || d.name end;
  new.region_code := s.region_code;
  return new;
end $$;
