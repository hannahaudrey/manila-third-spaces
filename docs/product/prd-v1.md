# Manila Third Spaces: PRD (V1)

> Last updated: 2026-11-30 · Working draft: [Claude Doc](https://claude.ai/artifact/Qez8BMnqC23EmWWgaCUT8y)

## Overview

V1 is a public map of Manila where anyone can add a third space and leave a rated review, with no account needed.

**Problem.** People in Manila looking for somewhere to work, study, or hang out outside home and the office don't have one place to find and compare cafes, libraries, parks, and co-working spots.

**Product.** A single-page web app built on a map. Places show as pins. Clicking the map adds a place, and clicking a pin shows its reviews.

**V1 goals**

- Ship a working, deployed app that a small group of friends can use to seed real places.
- Validate the core loop: find a place on the map, read reviews, add your own.
- Keep the data clean enough to support login, photos, and LLM features later.

## Users and use cases

V1 has one kind of user: an anonymous visitor in Metro Manila who wants somewhere to work, study, or hang out.

1. **Find a spot.** Browse the map, filter by category, or search by name, then compare places by average rating.
2. **Check a place.** Open a place to read its description and reviews.
3. **Add a place.** Click the map where a place is and enter its name, category, and description.
4. **Review a place.** Leave a 1–5 star rating with text and an optional display name.

## Scope

V1 is add-only and anonymous. Anything that needs an owner or an account waits.

| In V1 | Out of V1 |
| --- | --- |
| Map centered on Manila with a pin per place | Sign-in and user accounts |
| Add a place by clicking the map | Editing or deleting places and reviews in the app |
| Fixed categories: Cafe, Library, Park, Co-working | Photo uploads |
| Place panel with details, average rating, and reviews | Address lookup or geocoding |
| Add a review: 1–5 stars, text, optional display name | Opening hours, amenities, price |
| Filter by category, search by name | Moderation, reporting, spam protection |
| List view synced with the map | LLM features |

## Functional requirements

The app is a single page: the map, a side panel, and a top bar for search and filters.

### Map

- **M1.** On load, the map centers on Metro Manila (about 14.5995, 120.9842) at a zoom level showing the whole city.
- **M2.** Every place shows as a pin. Each category has its own pin color or icon.
- **M3.** Clicking a pin selects the place: it opens the place panel and highlights the place in the list.
- **M4.** Uses Leaflet with OpenStreetMap tiles, with the attribution OSM requires.

### Add a place

- **A1.** Clicking an empty spot on the map drops a temporary pin and opens the Add Place form.
- **A2.** Form fields: name (required, up to 80 characters), category (required, from the fixed list), description (optional, up to 280 characters).
- **A3.** The place's location is the clicked point. The user doesn't type an address.
- **A4.** On save, the place is stored, the temporary pin becomes a real one, and the new place is selected.
- **A5.** Cancel, or closing the form, removes the temporary pin.
- **A6.** If saving fails, the form stays open with what was typed and shows an error.

### Place panel

- **P1.** Shows name, category, description, average rating (to one decimal), and review count.
- **P2.** With no reviews yet, it shows "No reviews yet" in place of the average.
- **P3.** Lists reviews newest first, each with stars, text, display name (or "Anonymous"), and date.
- **P4.** The panel closes with a close button or by pressing Escape.

### Add a review

- **R1.** The place panel has a review form: star rating (required, 1–5), text (required, up to 1,000 characters), display name (optional, up to 40 characters).
- **R2.** On save, the review appears at the top of the list, and the average and count update right away.
- **R3.** If saving fails, the form keeps its input and shows an error.

### Discovery

- **D1. Category filter.** A toggle per category shows or hides its places on both the map and the list. All are on by default.
- **D2. Search.** A text box matches place names (case-insensitive, partial match). Picking a result centers the map on it and selects it.
- **D3. List view.** A list beside the map shows the places that pass the current filter and search, each with name, category, and average rating. Clicking one selects it and pans the map to it.
- **D4.** The list is sorted by average rating, highest first. Places with no reviews come last.

### Validation

- **V1.** Required fields and length limits are checked in the form and again in the database.
- **V2.** Text is trimmed. A name or review text that is only spaces is rejected.

## Data model

Two Supabase tables, `places` and `reviews`. Each review belongs to one place.

**places**

| Field | Type | Rules |
| --- | --- | --- |
| `id` | uuid | Primary key, auto-generated |
| `name` | text | Required, 1–80 characters |
| `category` | text | Required, one of: cafe, library, park, coworking |
| `description` | text | Optional, up to 280 characters |
| `lat` | double | Required, the clicked point |
| `lng` | double | Required, the clicked point |
| `created_at` | timestamptz | Defaults to now |

**reviews**

| Field | Type | Rules |
| --- | --- | --- |
| `id` | uuid | Primary key, auto-generated |
| `place_id` | uuid | Required, references `places.id` |
| `rating` | smallint | Required, 1–5 |
| `body` | text | Required, 1–1,000 characters |
| `display_name` | text | Optional, up to 40 characters; shown as "Anonymous" when empty |
| `created_at` | timestamptz | Defaults to now |

Average rating and review count are calculated from `reviews` (for example, with a database view), not stored on `places`.

## Constraints

V1 runs entirely in the browser against Supabase, with no backend of our own.

- **Stack.** React with Vite, Leaflet with OpenStreetMap tiles, and Supabase (Postgres) via its JavaScript client.
- **Access.** No login. Row-level security lets anyone read and insert places and reviews, but no one can update or delete through the API.
- **Keys.** Only Supabase's public (anon) key is used in the browser, loaded from `.env` and never committed.
- **Data size.** Up to a few hundred places, all loaded at once. No paging or map clustering in V1.
- **Devices.** Works in current desktop and mobile browsers. On narrow screens, the panel and list stack below the map.
- **Workflow.** GitHub Flow: every change goes through a branch and a pull request into `main`.

## Decisions

All V1 product questions are decided. No open questions remain.

| Decision | Choice |
| --- | --- |
| Categories | Fixed list: Cafe, Library, Park, Co-working |
| Reviewer identity | Optional display name, shown as "Anonymous" when blank |
| Editing and deleting | Add-only in the app. Bad data is cleaned up directly in Supabase. |
| Discovery | Average rating, category filter, name search, and list view are all in V1 |
| Duplicates | No duplicate warning in V1. Duplicates are cleaned up by hand in Supabase. |
| Spam | No rate limit in V1. Revisit before the app is shared publicly. |
| Hosting | Railway (Singapore), connected to GitHub. Supabase also in Singapore. See the [tech spec](../technical/tech-spec-v1.md). |
| Map bounds | No limit. Places can be added anywhere on the map. |

## Later

These are deferred, roughly in order. Login comes first because editing, photos, and moderation all need an owner.

1. Sign-in (Supabase Auth), with places and reviews tied to a user
2. Editing and deleting your own places and reviews
3. Photo uploads (Supabase Storage)
4. Place details: address, hours, wifi, outlets, price
5. LLM features: review summaries per place, natural-language search ("quiet cafe with outlets near Makati")
