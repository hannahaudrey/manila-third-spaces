-- V1 schema: places and reviews, a ratings view, and row-level security.
-- See docs/technical/tech-spec-v1.md → Database.

create table public.places (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  category    text not null check (category in ('cafe', 'library', 'park', 'coworking')),
  description text check (description is null or char_length(description) <= 280),
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  created_at  timestamptz not null default now()
);

create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  place_id     uuid not null references public.places (id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  body         text not null check (char_length(btrim(body)) between 1 and 1000),
  display_name text check (display_name is null or char_length(display_name) <= 40),
  created_at   timestamptz not null default now()
);

create index reviews_place_id_created_at_idx
  on public.reviews (place_id, created_at desc);

-- Every place with its average rating (null when no reviews) and review count.
-- security_invoker makes the view follow the RLS rules of the tables underneath.
create view public.places_with_stats
with (security_invoker = true) as
select
  p.*,
  round(avg(r.rating)::numeric, 1) as avg_rating,
  count(r.id)::int                 as review_count
from public.places p
left join public.reviews r on r.place_id = p.id
group by p.id;

alter table public.places  enable row level security;
alter table public.reviews enable row level security;

create policy "Anyone can read places"  on public.places  for select to anon, authenticated using (true);
create policy "Anyone can add places"   on public.places  for insert to anon, authenticated with check (true);
create policy "Anyone can read reviews" on public.reviews for select to anon, authenticated using (true);
create policy "Anyone can add reviews"  on public.reviews for insert to anon, authenticated with check (true);
-- No update or delete policies: those are denied through the API.
