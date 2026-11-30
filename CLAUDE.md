# CLAUDE.md

Manila Third Spaces is a web app for finding third spaces in Manila: cafes, libraries, parks, and co-working spots. V1 is an anonymous, add-only map. Anyone can add a place and leave a 1–5 star review, with no login.

The owner is building this to learn AI engineering and ship small LLM-powered products. When something non-obvious comes up, explain the why briefly.

## Source of truth

Read the relevant doc before starting work. These files win over memory or assumptions.

| Doc | Read it for |
| --- | --- |
| `docs/product/prd-v1.md` | What to build: scope, requirement IDs (M, A, P, R, D, V), decisions |
| `docs/technical/tech-spec-v1.md` | How to build it: architecture, schema SQL, RLS, performance budgets, layout, deployment |
| `docs/README.md` | Docs index, folder layout, naming conventions |
| GitHub issue #14 | The V1 implementation plan and ticket order (#2–#13) |

- The repo's markdown files are the source of truth. The PRD's Claude Doc copy is a draft and may be out of date.
- If a change contradicts a doc, stop and ask. Once it's agreed, update the doc in the same PR.
- New docs go in the right `docs/` subfolder and get a row in the `docs/README.md` index.

## Workflow: GitHub Flow

`main` is protected. Every change goes through a branch and a pull request, and direct pushes to `main` are rejected.

1. Start from the latest `main`: `git switch main && git pull`.
2. Create a branch named for the ticket: `feature/`, `fix/`, `chore/`, or `docs/` plus a short description (e.g. `feature/add-place`).
3. Keep each PR to one ticket. Commit small, focused changes with clear messages.
4. Push and open a PR with `gh pr create`. In the description:
   - `Closes #N` for the ticket
   - What changed and how it was tested
   - The PRD requirement IDs it covers
5. Check the change on the Railway PR preview before merging.
6. Merge with **squash and merge** (`gh pr merge N --squash`).

### Merge policy

The owner has authorized Claude to merge its own PRs after testing, so work keeps moving and each wave can branch from an up-to-date `main`. The owner reviews merged work on GitHub afterward.

Before merging, all of these must be true:

1. `npm run lint`, `npm run test`, and `npm run build` pass locally.
2. CI passes on the PR (once #3 is merged). Never merge with a failing or pending check.
3. The ticket's acceptance criteria were checked, and the PR description says how. For database changes, that means running the RLS and constraint tests against Supabase with the publishable key.
4. For UI changes, the app was run and the change checked at phone (375 px) and desktop (1280 px) widths, on the Railway PR preview once #5 is done.
5. Any test data added to the production database during testing is removed.

Then merge with `gh pr merge N --squash --delete-branch`, and pull `main` before starting the next ticket.

These PRs wait for the owner even if every check passes:

- RLS policy changes after the initial schema (#4)
- Anything that deletes or rewrites existing data
- Anything touching accounts, billing, secrets, or branch protection
- PRs where a test was skipped or an acceptance criterion couldn't be checked; say what's missing in the PR

Never force-push, rewrite published history, or change branch protection without asking.

## Tickets: GitHub Issues

All implementation work is tracked in GitHub Issues. No code changes without a ticket.

- **Before starting:** read the ticket (`gh issue view N`): its tasks, acceptance criteria, and dependencies. If a dependency isn't merged, say so before starting.
- **New work:** if the owner asks for something with no ticket, create one first with `gh issue create`, using the same format as the existing tickets:
  - **Summary**
  - **Branch** name
  - The **PRD and spec sections** it implements
  - **Tasks** as a checklist
  - **Acceptance criteria** as a checklist
  - **Depends on**
- **Labels and milestone:**
  - Type: `feature` or `chore` (`bug` for defects)
  - Area: `frontend`, `database`, `deploy`, or `performance`
  - `needs-owner` if a step needs the owner's accounts or dashboards
  - Milestone: `V1` while it's in V1 scope
- **While working:** tick off the ticket's task checkboxes as they're done. If the plan changes, update the ticket body instead of letting it go stale.
- **Out-of-scope findings:** for bugs, follow-ups, or ideas found along the way, open a new issue instead of growing the current PR. Mention it in the PR.
- **Closing:** the PR description says `Closes #N`, so merging closes the ticket. Don't close tickets by hand unless the work is abandoned (say why in a comment).
- **The plan:** issue #14 is the V1 plan. When a ticket is added, removed, or reordered, update #14's checklist and dependency diagram.

## Writing style

- Use standard US English everywhere: code, comments, commit messages, PRs, issues, docs, and UI text (e.g. "color," "center," "favorite").
- Write plainly: short sentences, active voice, specific facts over adjectives.
- UI copy is short and friendly. Use the exact strings from the PRD where it gives them ("No reviews yet," "Anonymous").

## Architecture at a glance

- Static React SPA on **Railway** (Singapore), served by Caddy using the root `Caddyfile`. There is no backend of our own.
- The browser calls **Supabase** (Singapore) directly using the publishable key. Map tiles come from **OpenStreetMap**.
- Stack: TypeScript (strict), React 19, Vite, Tailwind CSS v4, Leaflet + react-leaflet, `@supabase/supabase-js`, Vitest, oxlint. Node 22.
- PR previews on Railway use the **production** database. Test data added there is real.

## Rules that always apply

### Data and security
- The tables are `places` and `reviews`. Map and list data comes from the `places_with_stats` view in one request. Reviews load only when a place is opened.
- Categories are a fixed list: `cafe`, `library`, `park`, `coworking`. They're defined in `src/lib/categories.ts` and in a DB check constraint, so change both together.
- RLS allows only select and insert for `anon`. Never add update or delete policies in V1.
- Every schema change is a new SQL file in `supabase/migrations/`, reviewed in a PR. Never edit the schema by hand in the dashboard. After each migration, regenerate `src/lib/database.types.ts` and commit it.
- Validation limits must match in the form and in the DB: name 1–80, description ≤ 280, review 1–1,000, display name ≤ 40, rating 1–5. Trim text and reject whitespace-only values.
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are used. Never use the service-role or secret key, and never commit `.env` or `.env.local`.
- Render user text as plain React text. Never use `dangerouslySetInnerHTML`.

### Performance (the app must be fast)
- Budgets: initial JS ≤ 200 KB gzipped, CSS ≤ 30 KB gzipped, mobile LCP < 2.0 s, INP < 200 ms, CLS < 0.05, Lighthouse mobile ≥ 90.
- Search and filters run in memory (`useMemo`). Search is debounced by 150 ms.
- Pins are `CircleMarker`s on a canvas renderer (`preferCanvas`).
- Don't add a UI component library, date library, or state management library. Use `Intl.DateTimeFormat` and plain React state.
- Ask before adding any new runtime dependency, and say how much it adds to the bundle.

### Responsive layout
- Mobile-first, with one breakpoint at Tailwind's `md` (768 px).
- Phones: full-screen map, with the list, place panel, and forms in a bottom sheet. Desktop: 380 px left sidebar plus the map.
- Use `100dvh` for full height. Tap targets are at least 44 × 44 px. Keep visible focus states and keyboard support. Escape closes the panel.

### Scope
- V1 has no login, editing, deleting, photos, geocoding, rate limiting, or LLM features. Don't build them early. If one seems needed, raise it instead.

## Commands

These exist once ticket #2 (scaffold) is merged.

```sh
npm install        # install dependencies
npm run dev        # local dev server (needs .env.local; see .env.example)
npm run lint       # oxlint
npm run test       # Vitest
npm run build      # type check + production build
```

Before opening a PR, run `npm run lint`, `npm run test`, and `npm run build`. CI runs the same checks on every PR.

## Project layout

```
src/lib/         supabase client, generated DB types, categories, pure helpers (filter, sort, validation)
src/api/         Supabase queries: places.ts, reviews.ts
src/hooks/       usePlaces, useReviews
src/components/  MapView, TopBar, PlaceList, PlacePanel, AddPlaceForm, ReviewForm, StarRating
supabase/        migrations/
docs/            product/, technical/, decisions/, guides/
```

Put pure logic in `src/lib/` and cover it with Vitest tests. Components stay thin.
