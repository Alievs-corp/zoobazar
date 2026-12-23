# Content blocks

The home screen is server-driven. The API stores each piece as a row in `content_blocks` and serves it as JSON. The admin content builder (#53) writes these payloads; the mobile app (`apps/mobile/src/lib/home-content.ts`) reads them. This file is the contract between the two.

## Endpoints

| Endpoint | Returns |
|---|---|
| `GET /content/home` | Active `HERO`, `SHELF`, `MARQUEE` and `FOOTER` blocks, in `sortOrder`. `FOOTER` is added to `ContentService.HOME_TYPES` in #91 |
| `GET /content/announcement` | The first active `ANNOUNCEMENT` block, or `null` when there is none |

Each block is `{ id, key, type, payload, sortOrder }`. Scheduling (`startsAt`, `endsAt`) and `active` are applied by the API, not by the app.

## Admin endpoints

The admin content builder (`apps/admin/src/features/content`) edits blocks through `/admin/content/blocks`, for `STAFF` and `ADMIN` only (#91):

| Method | Path | Does |
|---|---|---|
| `GET` | `/admin/content/blocks?type=` | Every block, enabled or not, with `active`, `startsAt` and `endsAt` |
| `POST` | `/admin/content/blocks` | Create. The new block goes last in its type |
| `PUT` | `/admin/content/blocks/{id}` | Replace a block. The type cannot change |
| `DELETE` | `/admin/content/blocks/{id}` | Delete |
| `PUT` | `/admin/content/blocks/order` | `{ type, ids }`: the new order of every block of one type |

The API validates each payload against the tables below and writes every change to the audit log. A `PAGE` needs a `key`, which is its address; other keys are generated when left empty. The admin writes text as one string per language and requires Azerbaijani for required fields.

## Text

Every text field is either a plain string or one string per language:

```json
{ "az": "Yeni gələnlər", "en": "New Stuff in Town", "ru": "Новинки" }
```

The app shows the shopper's language, then falls back to `az`, `en`, `ru` in that order. An empty string counts as missing.

## Payloads

### `HERO`: one slide per block

| Field | Type | Required |
|---|---|---|
| `headline` | text | yes |
| `eyebrow` | text | no |
| `accent` | text | no, the word shown in the accent colour |
| `imageUrl` | string | no |
| `productSlug` | string | no, the product the slide opens |

### `SHELF`: one product shelf per block

The shelf names a query, not a list of products, so it stays current without editing. The app sends these as parameters of `GET /products`.

| Field | Type | Required |
|---|---|---|
| `title` | text | yes |
| `petType` | the catalogue `PetType`: `DOG`, `CAT`, `BIRD`, `FISH`, `SMALL_PET`, `REPTILE` or `OTHER` | no |
| `category` | category slug | no |
| `brand` | brand slug | no |
| `sort` | `newest`, `popular`, `rating`, `price_asc` or `price_desc` | no, default `newest` |
| `size` | 1 to 20 | no, default 10 |

A shelf whose query returns no products is not shown.

The mobile app still names pet types its own way (`SMALL`, `ACCESSORY`) and does not know `SMALL_PET`, `REPTILE` or `OTHER`, so it drops that filter today. Aligning the app's `PetType` with the catalogue is part of the API contract decision on #78.

### `MARQUEE`: the two rotated strips

| Field | Type |
|---|---|
| `dark` | list of text, the black strip |
| `blue` | list of text, the blue strip |

Only the first `MARQUEE` block with any text is used. An empty list keeps the bundled text for that strip.

### `FOOTER`

| Field | Type |
|---|---|
| `tagline` | text |
| `links` | list of `{ "label": text, "url": "https://..." }`; a link without a label or an `http(s)` address is dropped |
| `phone` | string |
| `email` | string |
| `copyright` | text |

Only the first `FOOTER` block with content is used. A missing field keeps the bundled value.

### `ANNOUNCEMENT`

| Field | Type | Required |
|---|---|---|
| `message` | text | yes |

No active announcement (`null`) hides the bar.

## Fallback

The app ships bundled content (`apps/mobile/src/content/home-fallback.ts`) and replaces it section by section:

- a section is replaced only when the API returns at least one valid block for it
- an invalid block is skipped and the other blocks still show
- before the first response, and when offline with nothing cached, the whole bundled home is shown
- the last response is cached on the device, so offline the shopper sees the last content they loaded

Sections not listed above (shop-for cards, mission, explainer, trust, lab report, newsletter) are bundled for now.
