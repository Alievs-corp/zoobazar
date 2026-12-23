# @zoobazar/admin

Admin and vendor web panel for ZooBazar. React 19, Vite, Tailwind 4, Redux Toolkit, Radix, Recharts, react-hook-form + zod, i18next (`az` default, `en`, `ru`).

## Run

```bash
pnpm --filter @zoobazar/admin dev
pnpm --filter @zoobazar/admin typecheck
pnpm --filter @zoobazar/admin lint
pnpm --filter @zoobazar/admin test
pnpm --filter @zoobazar/admin build
```

Copy `.env.example` to `.env`. `VITE_API_BASE_URL` points at the API (`/api/v1`). With `VITE_USE_MOCKS=true`, or when the API is unreachable, dashboard, products and orders reads fall back to `src/mocks`.

## Layout

Mirrors the Xeco admin dashboard: `components` (`ui`, `common`, `layout`), `features/<area>` (page, service, slice), `pages`, `routes`, `services`, `store`, `hooks`, `i18n`, `locales/<lng>/<namespace>.json`, `types`, `utils`, `mocks`, `test`.

- `services/endpoints.ts`: every admin and auth endpoint constant
- `services/apiClient.ts`: axios, bearer token, `ApiResponse<T>` unwrapping, single-flight refresh on 401
- `utils/permissions.ts`: `can(role, section)`, vendors see Orders, Sub-orders, Products, Inventory, Payouts, Reports, Coupons
- `components/common`: `DataTable`, `FormFields`, `StatCard`, `StatusBadge`, `ConfirmDialog`, `ImageUploader`, `PageHeader`, `RichTextField`, `DateRangePicker`

## Reference modules

Copy these when building a new section: `features/products` (list, create/edit form with variants, i18n fields) and `features/orders` (list, detail, status timeline, status change). Every other section is a `ModulePage` scaffold registered in `features/modules/modules.ts`; replace its entry in `App.tsx` with a real feature page.

## Rules

No comments in source, no hex literals (use theme tokens), Iconsax icons only, money as strings through `utils/money.ts`, every visible string through i18n with the same keys in all three languages. `src/test/sourceGuard.test.ts` enforces the first two.
