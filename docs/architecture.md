# ZooBazar architecture

## 1. Product

A multi-vendor pet-shop marketplace. Several zoo shops (vendors) list products; shoppers buy from one cart that can contain items from several vendors; the platform takes a commission and pays vendors out. Surfaces:

| Path | Surface | Stack |
|---|---|---|
| `apps/mobile` | Shopper app | Expo SDK 57, React Native, Expo Router, TanStack Query |
| `apps/admin` | Admin and vendor panel | React 19, Vite, Tailwind 4, Redux Toolkit |
| `apps/api` | REST API | Spring Boot 3, Java 21, Gradle, PostgreSQL, Redis, S3, Liquibase |
| `packages/design-tokens` | Colours, fonts, spacing | TypeScript + CSS |

Reused from existing Alievs-corp projects (adapt, do not rewrite):

| Need | Source |
|---|---|
| Expo app shell: session, secure storage, API client, offline banner, i18n, query persistence | `Alievs-corp/ideanest` `apps/mobile/src/lib`, `src/api` |
| Backend skeleton: JWT + refresh, roles, Redis blacklist, S3 media, `ApiResponse`, Liquibase, exception handling | `Alievs-corp/xeco-platform` `backend` |
| Payment adapter and idempotent confirmation | `Alievs-corp/ideanest` `apps/api/.../payment`, `docs/providers/epoint.md` |
| Admin shell: layout, routing, tables, forms, Radix wrappers, i18n | `Alievs-corp/xeco-platform` `admin-dashboard` |
| Git, label, template and CI conventions | `Alievs-corp/ideanest` `.github`, `CLAUDE.md` |

## 2. Roles

| Role | Can |
|---|---|
| `USER` | Browse, order, review, manage own account |
| `VENDOR` | Manage own shop, products, stock, orders, payouts (admin panel, scoped to the vendor) |
| `STAFF` | Admin panel access limited by granted permissions |
| `ADMIN` | Everything, including vendors, commissions, content, settings |

## 3. Domain model

All IDs are UUID. All timestamps UTC ISO-8601. All money is a string, currency `AZN`.

- `User` (phone, email, name, role, status, locale)
- `Address` (user, label, city, district, street, building, apartment, lat, lng, default)
- `Vendor` (name, slug, logo, status, commissionRate, contact, bank details reference)
- `Category` (parent, name, slug, image, sortOrder, petType)
- `Brand`
- `Product` (vendor, category, brand, name, slug, description, status, petType, images, attributes, rating)
- `ProductVariant` (product, sku, name, price, compareAtPrice, stock, lowStockThreshold, weight, barcode)
- `StockAdjustment` (variant, actor, delta, stockAfter, reason, note): changes made in the panel; order reservations and releases are not in it
- `Cart`, `CartItem` (variant, quantity, price snapshot)
- `Wishlist`
- `Order` (user, number, status, address snapshot, subtotal, discount, deliveryFee, total, paymentStatus, couponCode)
- `SubOrder` (order, vendor, items, status, commission, payoutAmount)
- `OrderItem` (subOrder, variant snapshot, unitPrice, quantity)
- `Payment` (order, provider, providerReference, amount, status, idempotencyKey, rawPayloadRef)
- `Refund`
- `Coupon` (code, type, value, minOrder, usageLimit, validFrom, validTo, vendor optional)
- `Review` (user, product, rating, text, images, status)
- `Payout` (vendor, period, amount, status, reference)
- `DeliveryZone` (name, fee, freeThreshold, etaDays)
- `ContentBlock` (home hero slides, shelves, marquee, announcement bar, footer links, static pages)
- `Notification`, `DeviceToken`
- `AuditLog` (actor, action, entity, entityId, before, after, ip, at)

## 4. Order and payment state machines

Order: `PENDING_PAYMENT` -> `PAID` -> `PROCESSING` -> `SHIPPED` -> `DELIVERED` -> `COMPLETED`; branches `CANCELLED`, `REFUND_REQUESTED`, `REFUNDED`. Cash on delivery goes `PENDING_PAYMENT` -> `PROCESSING` directly and becomes paid on delivery.

SubOrder follows the vendor's fulfilment independently: `NEW` -> `ACCEPTED` -> `PACKED` -> `SHIPPED` -> `DELIVERED`, or `REJECTED`.

Payment: `CREATED` -> `PENDING` -> `SUCCEEDED` | `FAILED` | `EXPIRED`; refunds `PARTIAL` | `FULL`.

Stock is reserved when the order is created and released on `FAILED`, `EXPIRED` or `CANCELLED`. A scheduler expires unpaid orders after 15 minutes. Payment confirmation is idempotent on `idempotencyKey` and on the provider callback reference.

## 5. Payments

Provider: Epoint (card payments in Azerbaijan), behind a `PaymentProvider` interface so another gateway is a new adapter. Flow: `POST /api/v1/payments/checkout` creates the order and returns a hosted payment URL; the mobile app opens it in an in-app browser; the provider calls `POST /api/v1/payments/callback/epoint` (signature verified); the app polls `GET /api/v1/orders/{id}` until `paymentStatus` settles. Local development uses `Alievs-corp/epoint-sandbox`. Cash on delivery is a second method.

Card data never touches ZooBazar servers.

## 6. API

Base path `/api/v1`. Envelope `{ success, message, data }`. Paginated lists return `Page<>` (`content`, `page`, `size`, `totalElements`, `totalPages`). Auth is `Authorization: Bearer <jwt>`; access token 1 h, refresh token 30 d, rotation on refresh, Redis blacklist on logout.

### Public and shopper

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/refresh`, `POST /auth/logout` |
| Content | `GET /content/home`, `GET /content/pages/{slug}`, `GET /content/announcement` (payloads in [content-blocks.md](content-blocks.md)) |
| Catalogue | `GET /categories`, `GET /products` (q, category, petType, brand, price range, sort, page), `GET /products/{slug}`, `GET /products/{id}/reviews`, `GET /search/suggest`, `GET /search/trending` |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{id}`, `DELETE /cart/items/{id}`, `POST /cart/coupon`, `DELETE /cart/coupon` |
| Wishlist | `GET /wishlist`, `PUT /wishlist/{productId}`, `DELETE /wishlist/{productId}` |
| Checkout | `GET /checkout/quote`, `POST /payments/checkout`, `POST /payments/callback/epoint` |
| Orders | `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `POST /orders/{id}/reorder`, `GET /reorder/products` |
| Account | `GET /me`, `PATCH /me`, `GET/POST/PATCH/DELETE /me/addresses`, `POST /me/device-tokens`, `GET /notifications` |
| Reviews | `POST /products/{id}/reviews` |

Reorder: `POST /orders/{id}/reorder` returns the ordered items with the old price, the current price, the stock and an availability (`AVAILABLE`, `OUT_OF_STOCK`, `UNAVAILABLE`). It does not change the server cart: the cart on the phone is the source of truth and is synced before pricing, so the app merges the items itself. `GET /reorder/products` lists the last purchase of each variant.

### Admin and vendor (`/admin/*`, role-scoped)

| Area | Endpoints |
|---|---|
| Dashboard | `GET /admin/dashboard/summary`, `/sales`, `/top-products`, `/low-stock` |
| Catalogue | CRUD `/admin/products`, `/admin/products/{id}/variants`, `/admin/categories`, `/admin/brands`, bulk import `POST /admin/products/import`, media `POST /admin/media` |
| Inventory | `GET /admin/inventory`, `GET /admin/inventory/summary`, `GET/POST /admin/inventory/{variantId}/adjustments`, `PUT /admin/inventory/{variantId}/threshold` |
| Orders | `GET /admin/orders`, `GET /admin/orders/{id}`, `PATCH /admin/orders/{id}/status`, `POST /admin/orders/{id}/refund`, `GET /admin/sub-orders`, `PATCH /admin/sub-orders/{id}/status` |
| Customers | `GET /admin/users`, `GET /admin/users/{id}`, `PATCH /admin/users/{id}/status` |
| Vendors | CRUD `/admin/vendors`, `POST /admin/vendors/{id}/approve`, `/suspend` |
| Payments and payouts | `GET /admin/payments`, `GET /admin/payouts`, `POST /admin/payouts/{id}/mark-paid`, `GET /admin/reports/*` |
| Marketing | CRUD `/admin/coupons`, `/admin/content/*` (hero slides, shelves, marquee, announcement, footer, pages), push `POST /admin/notifications/broadcast` |
| Delivery | CRUD `/admin/delivery-zones` |
| Reviews | `GET /admin/reviews`, `PATCH /admin/reviews/{id}/status` |
| Staff and settings | CRUD `/admin/staff`, `GET/PATCH /admin/settings`, `GET /admin/audit-logs` |

## 7. Admin panel

Sections: Dashboard, Orders, Sub-orders, Products, Categories, Brands, Inventory, Customers, Vendors, Payments, Payouts, Refunds, Coupons, Content (Home builder, Announcement, Pages), Reviews, Delivery zones, Notifications, Reports, Staff and roles, Settings, Audit log. Vendor users see only their own data in the sections that apply to them.

## 8. Cross-cutting

- Security: bcrypt not needed (OTP login), rate limits on OTP and payment endpoints, role checks on every `/admin` route, validation on every DTO
- Observability: structured logs, health endpoint, request id header
- i18n: `az` (default), `en`, `ru`; content fields hold translations as `{ az, en, ru }`
- Media: S3-compatible bucket, signed upload URLs, WebP conversion, 4:5 and 1:1 crops
- Push: Expo push tokens, order status notifications
- Environments: `local`, `staging`, `production`; secrets only in environment variables, `.env.example` lists names without values
- Deployment: API and admin containerised for Coolify; mobile builds through EAS

## 9. Delivery order

1. Foundation: monorepo, CI, tokens, API skeleton, mobile shell, admin shell
2. Auth and accounts
3. Catalogue and content
4. Cart, checkout, payments
5. Orders, fulfilment, reorder
6. Admin panel sections
7. Vendors, commissions, payouts
8. Notifications, reviews, search polish
9. Hardening, release
