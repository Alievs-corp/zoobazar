# @zoobazar/mobile

Expo (SDK 57) shopper app for ZooBazar. Read `CLAUDE.md`, `docs/design-spec.md` and `docs/motion-system.md` at the repo root first.

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `ZOOBAZAR_API_ORIGIN` | `http://localhost:8080` | API origin, without `/api/v1`. Android emulator needs `http://10.0.2.2:8080` |

The value is read in `app.config.ts` and exposed through `expo-constants`. Without a reachable backend the app renders bundled fallback content from `src/content/`.

## Scripts

| Script | What |
|---|---|
| `pnpm start` | Expo dev client server |
| `pnpm android` / `pnpm ios` | Native build and run |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | Same as typecheck |
| `pnpm test` | Jest (jest-expo): money, cart, stagger, i18n parity, source guard |

## Layout

| Path | What |
|---|---|
| `src/app` | Expo Router routes |
| `src/api` | Fetch client, `ApiResponse<T>` unwrapping, typed query hooks |
| `src/lib` | Session, auth, i18n, locale, money, connectivity, offline cache |
| `src/store` | Cart (zustand + MMKV), menu sheet state |
| `src/components` | Shared UI; `motion/` holds every animation component |
| `src/content` | Fallback home content and mock catalogue |
| `src/i18n/messages` | `az` (default), `en`, `ru` |
