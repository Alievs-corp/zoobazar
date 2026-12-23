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
| `pnpm test` | Jest (jest-expo): money, cart, stagger, i18n parity, source guard, gallery coverage |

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
| `src/dev` | Development-only tooling: the component gallery |

## Component gallery

A development-only route at `/dev/gallery` renders every component from `docs/design-spec.md` section 6, the colour and type tokens, and every shared motion component, for side-by-side comparison with `docs/design-reference/frame-*.jpg`. "Replay motion" remounts the entry animations.

Open it from a running dev build with `npx uri-scheme open zoobazar://dev/gallery --android` (or `--ios`), or by entering that URL on the device.

The route is gated on `__DEV__`: in a release bundle Metro folds the condition, the gallery module is never bundled, and the route redirects to Home. Sections are registered in `src/dev/gallery-sections.ts`; `src/dev/gallery.test.tsx` fails if a component row is added to design-spec section 6 or a component is exported from `components/motion` without a gallery section.
