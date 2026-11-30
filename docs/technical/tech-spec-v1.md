# Manila Third Spaces: Technical Spec (V1)

> Last updated: 2026-11-30 · Implements: [PRD V1](../product/prd-v1.md)

V1 is a static React app served by Railway. The browser talks directly to Supabase for data and to OpenStreetMap for map tiles. There is no backend of our own. Both Railway and Supabase run in Singapore, the closest region to Manila.

## Architecture

```
                    ┌──────────────────────────────┐
                    │  Browser (desktop / mobile)  │
                    │  React + Leaflet SPA         │
                    └──┬──────────────┬─────────┬──┘
     HTML, JS, CSS     │              │ data    │ map tiles
     (once, cached)    │              │ (HTTPS) │
                       ▼              ▼         ▼
     ┌──────────────────────┐  ┌────────────────────┐  ┌──────────────────┐
     │ Railway (Singapore)  │  │ Supabase (Singapore)│  │ OpenStreetMap    │
     │ Caddy serves dist/   │  │ REST API → Postgres │  │ tile servers     │
     └──────────▲───────────┘  │ RLS: read + insert  │  └──────────────────┘
                │              └─────────▲──────────┘
     auto-deploy│on push / PR            │ SQL migrations
     ┌──────────┴───────────┐            │ (supabase/migrations)
     │ GitHub repo          │────────────┘
     │ main + PR branches   │
     └──────────────────────┘
```

- **Railway** only serves static files. It builds the app on every push to `main` and on every pull request.
- **Supabase** stores places and reviews. The browser calls its REST API using the public (publishable) key. Row-level security limits that key to reading and inserting.
- **OpenStreetMap** serves map tiles directly to the browser.

## Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Language | TypeScript (strict) | Types for DB rows are generated from Supabase |
| UI | React 19 | Function components and hooks |
| Build | Vite | `tsc -b && vite build` so type errors fail the build |
| Styling | Tailwind CSS v4 | Via `@tailwindcss/vite`; mobile-first classes |
| Map | Leaflet 1.9 + react-leaflet | OSM tiles, canvas-rendered pins |
| Data | `@supabase/supabase-js` v2 | Direct from browser |
| Lint | oxlint (Vite's default React + TS linter) | Runs in CI |
| Tests | Vitest | Pure logic only (filter, search, sort, validation) |
| Runtime | Node 22 LTS | Build time only; pinned in `package.json` `engines` and `.nvmrc` |
| Hosting | Railway, Singapore | Railpack auto-detects Vite and serves `dist/` with Caddy |
| Database | Supabase free tier, Singapore | Postgres 15+ |

Exact package versions are set by the scaffold and locked in `package-lock.json`.

## Project structure

```
.
├── docs/                      # product + technical docs
├── supabase/
│   └── migrations/            # SQL migrations, applied in filename order
├── public/                    # static files copied as-is
├── src/
│   ├── main.tsx               # entry point
│   ├── App.tsx                # layout: top bar, map, side panel / sheet
│   ├── lib/
│   │   ├── supabase.ts        # Supabase client (reads env vars)
│   │   ├── database.types.ts  # generated from Supabase, do not edit
│   │   ├── categories.ts      # category list, labels, pin colors
│   │   └── places.ts          # filter, search, sort helpers (+ tests)
│   ├── api/
│   │   ├── places.ts          # fetchPlaces, createPlace
│   │   └── reviews.ts         # fetchReviews, createReview
│   ├── hooks/
│   │   ├── usePlaces.ts       # loads places, exposes add + refresh
│   │   └── useReviews.ts      # loads reviews for the selected place
│   ├── components/
│   │   ├── MapView.tsx        # Leaflet map, pins, click-to-add
│   │   ├── TopBar.tsx         # search box + category toggles
│   │   ├── PlaceList.tsx      # list view
│   │   ├── PlacePanel.tsx     # details, rating, reviews
│   │   ├── AddPlaceForm.tsx
│   │   ├── ReviewForm.tsx
│   │   └── StarRating.tsx     # display + input
│   └── index.css              # Tailwind import + Leaflet CSS
├── Caddyfile                  # cache headers + SPA fallback (overrides Railpack default)
├── .env.example               # variable names, no values (committed)
├── .nvmrc
└── .github/workflows/ci.yml
```

## Database

All schema changes are SQL files in `supabase/migrations/`, reviewed in a PR, then applied to the Supabase project. Nobody edits the schema by hand in the dashboard.

### Tables

```sql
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
```

Category is a `check` constraint, not a Postgres enum, so adding a category later is a one-line migration.

### Ratings view

The map and list need every place with its average rating and review count. One view returns that in a single request.

```sql
create view public.places_with_stats
with (security_invoker = true) as
select
  p.*,
  round(avg(r.rating)::numeric, 1) as avg_rating,   -- null when no reviews
  count(r.id)::int                 as review_count
from public.places p
left join public.reviews r on r.place_id = p.id
group by p.id;
```

`security_invoker = true` makes the view follow the same RLS rules as the tables underneath.

### Row-level security

```sql
alter table public.places  enable row level security;
alter table public.reviews enable row level security;

create policy "Anyone can read places"   on public.places  for select to anon, authenticated using (true);
create policy "Anyone can add places"    on public.places  for insert to anon, authenticated with check (true);
create policy "Anyone can read reviews"  on public.reviews for select to anon, authenticated using (true);
create policy "Anyone can add reviews"   on public.reviews for insert to anon, authenticated with check (true);
-- No update or delete policies: those are denied through the API.
```

Cleanup (duplicates, spam) is done in the Supabase dashboard or SQL editor, which bypasses RLS.

### Generated types

After each migration, regenerate `src/lib/database.types.ts` (Supabase CLI `supabase gen types typescript` or the Supabase MCP) and commit it in the same PR.

## Data flow

| Action | Request | Then |
| --- | --- | --- |
| App loads | `select * from places_with_stats` (one request, all places) | Pins and list render from this array |
| Filter / search | None: done in memory | `useMemo` over the loaded array |
| Select a place | `select * from reviews where place_id = ? order by created_at desc` | Panel shows reviews; cached per place for the session |
| Add a place | `insert into places … returning *` | Add the returned row to the array (avg null, count 0) and select it |
| Add a review | `insert into reviews … returning *` | Prepend to the cached reviews; recompute that place's avg and count locally |

- State is plain React (`useState` / `useReducer` in hooks). No global state library; the data is small.
- Inputs are trimmed and validated in the form (same limits as the DB). DB check constraints are the final guard (PRD V1, V2).
- On a failed insert, the form keeps its values and shows the error message (PRD A6, R3).
- No real-time updates in V1. New places from other people appear on the next page load.

## Performance

Goal: the map is usable within 2 seconds on a mid-range phone on 4G in Manila, and every interaction after that feels instant.

### Budgets

| Metric | Target |
| --- | --- |
| Initial JS (gzipped) | ≤ 200 KB |
| Initial CSS (gzipped) | ≤ 30 KB |
| Largest Contentful Paint (mobile, 4G) | < 2.0 s |
| Interaction to Next Paint | < 200 ms |
| Cumulative Layout Shift | < 0.05 |
| Lighthouse mobile performance score | ≥ 90 |

### How we hit them

- **Close servers.** Railway and Supabase both in Singapore, about 30–50 ms from Manila.
- **One data request on load.** The `places_with_stats` view returns everything the map and list need. Reviews load only when a place is opened.
- **Long-lived caching.** Vite fingerprints JS and CSS file names, so Caddy serves `/assets/*` with `Cache-Control: public, max-age=31536000, immutable`. `index.html` is `no-cache` so deploys show up right away.
- **Compression.** Caddy serves gzip and zstd.
- **Early connections.** `<link rel="preconnect">` to the Supabase URL and the OSM tile server in `index.html`.
- **Cheap pins.** Pins are Leaflet `CircleMarker`s on a canvas renderer (`preferCanvas`), colored by category. A few hundred markers stay smooth; no DOM node per pin.
- **In-memory filtering.** Search and category filters run on the loaded array with no network calls. Search input is debounced by 150 ms.
- **No layout shift.** The map container has a fixed size from first paint. Loading states use skeletons the same size as the content.
- **Small dependencies.** No UI component library, no date library (`Intl.DateTimeFormat` instead), no state library.
- **Check on every PR.** CI prints the built bundle sizes. Run Lighthouse on the Railway PR preview before merging UI changes.

## Responsive layout

Mobile-first with one breakpoint at Tailwind's `md` (768 px).

| | Phone (< 768 px) | Tablet / desktop (≥ 768 px) |
| --- | --- | --- |
| Map | Full screen | Fills the space right of the sidebar |
| Top bar | Search box; category chips scroll sideways | Search box and category chips in one row |
| List | Bottom sheet, collapsed to a handle; drag or tap to expand | Left sidebar, 380 px |
| Place panel | Bottom sheet over the map, up to 85% of screen height | Replaces the list in the sidebar, with a back button |
| Add place form | Bottom sheet | Sidebar |

- Tap targets are at least 44 × 44 px.
- Uses `100dvh` so the layout fits mobile browser toolbars.
- Escape closes the panel (PRD P4). Forms are keyboard-navigable with visible focus states.
- Supported: the last 2 versions of Chrome, Safari (including iOS), Firefox, and Edge.

## Configuration

| Variable | Where it's set | Used for |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `.env.local` (local), Railway service variables | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env.local` (local), Railway service variables | Public key, safe in the browser because of RLS |

- `VITE_` variables are baked into the JS at build time. Railway exposes service variables during the build. Changing one triggers a redeploy.
- `.env.example` lists the names with no values and is committed. `.env.local` is git-ignored.
- The Supabase secret / service-role key is never used in this app.

## Deployment

### Railway

- **Account:** your own Railway account, with the GitHub repo `hannahaudrey/manila-third-spaces` connected.
- **Service:** one service built from the repo root. Railpack detects Vite, runs `npm run build`, and serves `dist/` with Caddy. Our root `Caddyfile` replaces the default to add cache headers and SPA fallback.
- **Region:** Southeast Asia (Singapore).
- **Production:** deploys automatically on every merge to `main`. Uses the Railway-provided `*.up.railway.app` domain for now.
- **PR environments:** turned on in Project Settings → Environments. Each PR gets its own temporary URL, deleted when the PR is merged or closed.
- **Variables:** the two `VITE_` variables are set on the production environment; PR environments inherit them.

PR previews point at the same Supabase database as production, because the free tier has no database branching. Data you add while testing a preview is real data, so clean it up or test on throwaway places.

### Caddyfile

```caddyfile
:{$PORT:8080} {
    root * dist
    encode zstd gzip

    @assets path /assets/*
    header @assets Cache-Control "public, max-age=31536000, immutable"

    @html path / /index.html
    header @html Cache-Control "no-cache"

    try_files {path} /index.html
    file_server
}
```

### Supabase

- **Project:** created in Singapore (`ap-southeast-1`) on the free tier.
- **Migrations:** applied from `supabase/migrations/` after the PR that adds them is merged.
- **Pausing:** free projects pause after about a week with no activity. If that happens, restore the project from the dashboard.

## CI and quality

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every pull request:

1. `npm ci`
2. `npm run lint`
3. `npm run test` (Vitest)
4. `npm run build` (includes the type check), then prints bundle sizes

Once CI is stable, it becomes a required status check on `main`, alongside the existing PR-only rule.

## Security

- The publishable key is public by design. RLS only allows reading and inserting; there are no update or delete policies.
- DB check constraints enforce every length and value limit, even if someone bypasses the UI.
- React escapes all user text when rendering. No `dangerouslySetInnerHTML`.
- No user accounts, so no personal data is stored beyond an optional display name.
- No rate limiting in V1 (PRD decision). Revisit before sharing the app publicly.

## Build order

Each step is one branch and one PR.

1. `feature/scaffold`: Vite + React + TS + Tailwind, oxlint, Vitest, `.env.example`, `.nvmrc`, `Caddyfile`, CI workflow.
2. `feature/database`: create the Supabase project, add the migration (tables, view, RLS), generate types.
3. `chore/railway-deploy`: connect Railway, set variables and region, turn on PR environments, confirm the first deploy.
4. `feature/map`: map centered on Manila, pins from `places_with_stats`, category colors.
5. `feature/add-place`: click to add, form, insert.
6. `feature/place-panel`: details, reviews list, review form.
7. `feature/discovery`: search, category filter, list view, sorting.
8. `chore/perf-pass`: check budgets with Lighthouse on the preview, fix what's over.
