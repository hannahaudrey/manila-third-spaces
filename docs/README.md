# Docs

Reference docs for Manila Third Spaces. Start here.

## Index

| Doc | What it covers |
| --- | --- |
| [product/prd-v1.md](product/prd-v1.md) | V1 product requirements: scope, functional requirements, data model |
| [technical/tech-spec-v1.md](technical/tech-spec-v1.md) | V1 technical spec: architecture, schema, performance, responsive layout, Railway deployment |

## Layout

```
docs/
├── README.md        # this index
├── product/         # what we're building and why: PRDs, feature specs
├── decisions/       # one file per significant decision (why X over Y)
├── technical/       # how it works: architecture, database schema, setup
└── guides/          # how-tos: running locally, deploying, workflows
```

Folders are created when their first doc is added.

## Conventions

- **File names:** lowercase with hyphens, e.g. `prd-v1.md`, `supabase-schema.md`.
- **Versioned docs:** add a suffix (`prd-v2.md`) instead of overwriting when the scope changes a lot.
- **Decisions:** number them in order, e.g. `decisions/0001-no-login-in-v1.md`.
- **Index:** add every new doc to the table above.
- **Header:** start each doc with a `Last updated: YYYY-MM-DD` line.
