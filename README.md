# Manila Third Spaces

A web app for discovering third spaces in Manila: cafes, libraries, parks, and co-working spots where people can hang out, work, or study.

## V1 scope

- Map centered on Manila (Leaflet + OpenStreetMap) showing saved places
- Click the map to add a place (name, category, short description)
- Click a place to see its reviews and add one (1–5 stars + text)
- Places and reviews stored in Supabase
- No login yet

**Stack:** React + Vite, Supabase

## Docs

Product and technical reference docs live in [`docs/`](docs/README.md). Start with the [V1 PRD](docs/product/prd-v1.md).

## Getting started

Requires Node 22.12+ (`nvm use` reads `.nvmrc`).

```sh
npm install
cp .env.example .env.local   # then fill in the Supabase URL and publishable key
npm run dev                  # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server with hot reload |
| `npm run lint` | Lint with oxlint |
| `npm run test` | Run unit tests (Vitest) |
| `npm run build` | Type check and production build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Workflow (GitHub Flow)

`main` is always working and deployable. Nobody pushes to it directly.

1. Branch off the latest `main`:
   ```sh
   git switch main && git pull
   git switch -c feature/short-description
   ```
2. Commit small, focused changes on the branch.
3. Push and open a pull request:
   ```sh
   git push -u origin HEAD
   gh pr create --fill
   ```
4. Review the diff, then squash-merge on GitHub. The branch is deleted automatically.
5. Pull the updated `main` locally and start the next branch.

Branch name prefixes: `feature/`, `fix/`, `chore/`, `docs/`.
