# ZooBazar

Multi-vendor pet-shop marketplace: Expo mobile app, React admin panel, Spring Boot API.

Working name. The product name is not final.

## Read first

1. `CLAUDE.md`: rules for every contributor
2. `docs/design-spec.md`: the locked design, with frames in `docs/design-reference/`
3. `docs/architecture.md`: domain, API, payments, roadmap

## Layout

| Path | What |
|---|---|
| `apps/mobile` | Shopper app (Expo) |
| `apps/admin` | Admin and vendor panel (Vite) |
| `apps/api` | REST API (Spring Boot) |
| `packages/design-tokens` | Colours, fonts, spacing |

## Setup

```bash
pnpm install
pnpm dev:api
pnpm dev:admin
pnpm dev:mobile
```

Requires Node 22+, pnpm 11, Java 21, PostgreSQL, Redis.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm check:no-comments
pnpm test:api
```
