# ZooBazar design spec

The source of truth for how the mobile app looks. It was measured from the reference video `docs/design-reference/reference.mp4` (a pet-food storefront app, 1080x1920, 31 s) and its frames `docs/design-reference/frame-01.jpg` to `frame-16.jpg`. The finished app must be visually indistinguishable in structure, rhythm and mood. Brand names, logos and product photos in the reference are placeholders for ZooBazar's own.

Tokens live in `packages/design-tokens`. Never write a value here into a screen by hand.

---

## 1. Mood

Loud, playful, confident, sticker-like. Heavy condensed uppercase headlines, hand-written marker accents, flat saturated colour blocks, photography of pets wearing sunglasses, big rounded cards. Calm white space between loud blocks. No gradients on surfaces, no glassmorphism, no thin light fonts.

## 2. Colour

| Role | Token | Value | Where |
|---|---|---|---|
| Primary | `orange500` | `#FF4D06` | Hero backgrounds, footer block, primary buttons, price badges |
| Primary hover/press | `orange600` | `#EC3602` | Pressed state, pills |
| Announcement bar | `orange400` | `#FF6A2B` | Top strip |
| Page background | `white` | `#FFFFFF` | Default screens |
| Soft section | `cream` | `#FDF0DE` | Explainer sections, alternate bands |
| Dark section | `charcoal` | `#373737` | Proof / lab-report sections |
| Footer dark | `ink` | `#1E1E1E` | Footer, primary text, CTA on light |
| Category: pink | `pink500` / `pinkSoft` | `#F9568F` / `#FBA9C8` | Product tiles with pink backdrop |
| Category: blue | `sky500` / `sky300` | `#1E9BE8` / `#7DDEFB` | Feature banners, nutrient tags |
| Nutrient tags | `purple500`, `pink600`, `orange600`, `sky300` | | Pill chips on dark sections |

Text on orange, charcoal and ink is `white`. Text on white and cream is `ink`. Never use orange text on white below 24 px. Success is green (`success`), never orange.

## 3. Typography

| Role | Font | Style |
|---|---|---|
| Display | Anton | Uppercase, line-height 1.05 to 1.1, tight tracking. Section headlines, hero copy, product names on tiles |
| Body | Inter | 400 regular, 500 medium, 600 semibold, 700 bold. Titles such as "New Stuff in Town" are Inter 700 at 28 |
| Script | Caveat 700 | Hand-written accent, slightly rotated (-4 to 4 deg), used for one or two words per section and for annotations with a hand-drawn arrow |

Sizes: hero display 48 to 64, section display 36 to 48, section title 28, card title 18 to 22, body 16, meta 12 to 14.

## 4. Shell

### Announcement bar
Height 32, `orange400` background, white Inter 500 at 12, centred text. Dismissible by the shop owner from the admin panel (message and visibility are server-driven).

### Header
Height 56, white, no shadow. Left: menu icon. Centre: logo wordmark. Right: search icon, cart icon with a count badge (`orange500`, white text). Icons are Iconsax linear, 24 px.

### Bottom tab bar
Six tabs in this order, always labelled, white background, 1 px top border `border`, height 64 plus the safe-area inset.

| # | Key | Label | Iconsax icon |
|---|---|---|---|
| 1 | `home` | Home | `Home2` |
| 2 | `menu` | Menu | `Menu` |
| 3 | `search` | Search | `SearchNormal1` |
| 4 | `shop` | Shop | `Category` |
| 5 | `cart` | Cart | `Bag2` |
| 6 | `reorder` | Reorder | `Repeat` |

Inactive: `stone`, linear icon, Inter 500 at 11. Active: `ink`, bold icon variant, Inter 700 at 11. The `menu` tab opens the full menu sheet (categories, account, help) rather than a route. The cart tab carries the same count badge as the header.

## 5. Screens and sections

Every screen is a vertical scroll of full-width bands. Bands alternate backgrounds. Horizontal screen padding is 16.

### 5.1 Home
1. **Hero carousel**: full-bleed orange band, 4:5 ratio, photo cut-out on the right, Anton headline on the left (for example "WE CAN, SO WE CANNED") with the word accent in `yellow400` or white, a black pill button "Shop Now" with an arrow icon, pagination dots bottom-left. Auto-advance every 5 s, swipeable.
2. **New Stuff in Town**: Inter 700 28 centred title, horizontal snap list of product tiles. A tile is a large rounded (24) card on a saturated backdrop (pink, green, blue), product pack shot, Anton product name overlay, and a "STARTING @ price" badge bottom-left.
3. **Marquee strip**: a black band rotated about -3 deg, white uppercase Inter 600 at 12, text scrolling slowly, overlapped by a blue band rotated 2 deg.
4. **Shop for Cats / Shop for Dogs**: two side-by-side white rounded cards with a large ghosted Anton word behind a sunglasses-wearing pet cut-out and an orange "SHOP FOR CATS" label tab at the bottom.
5. **Mission banner**: orange band with a character illustration, Anton headline "FIXING WHAT'S BROKEN", Caveat accent on "WE'RE".
6. **Explainer sections** (cream and white bands): Anton display headline with a Caveat accent and a hand-drawn arrow, speech-bubble callouts with rotated stamps, icon + icon = result equations ("JUNK + VITAMINS = STILL JUNK").
7. **Trust section** (`charcoal`): Anton headline, circular ingredient photo, nutrient pill chips (Phosphorus, Zinc, Iron, Selenium) with offset placement.
8. **Lab report block** (`orange500`): Anton headline, black rounded card with a QR code and a full-width orange "Click Here" button.
9. **Newsletter / social**: orange band, short body copy centred, row of social icons.
10. **Footer** (`ink`): wordmark, tagline, two-column link list (For Cats, For Dogs, Super Saver Packs, About, Lab Reports, Contact Us, Blogs, Privacy Policy), phone, email, copyright line.

Home content is server-driven: the admin panel manages hero slides, product shelves, marquee text, the announcement bar and the footer links.

### 5.2 Shop (catalogue)
Category chips on top (All, Cats, Dogs, Birds, Fish, Small pets, Accessories), filter and sort bar, two-column product grid using the tile style from 5.1, infinite scroll.

### 5.3 Product
Full-bleed image gallery with dots, Anton title, price (large) with strike-through compare-at price and a discount badge in `orange500`, variant selector (size, flavour) as pill chips, quantity stepper, a sticky bottom bar with "Add to Cart" in a black pill, accordions (Details, Ingredients, Feeding guide, Delivery), reviews, related products.

### 5.4 Cart
Line items with image, name, variant, stepper and remove, coupon field, delivery estimate, summary card (subtotal, discount, delivery, total), black pill "Checkout" CTA. A free-delivery progress bar tied to the announcement bar threshold.

### 5.5 Checkout and payment
Address step, delivery method, payment method (card via the payment gateway, cash on delivery), order summary, a single pay button. No animation on this screen except the button loading state.

### 5.6 Orders and Reorder
Orders list with status chips; order detail with a timeline. The **Reorder** tab lists previously purchased products and past orders with a one-tap "Reorder" button that refills the cart.

### 5.7 Menu sheet
Slides up from the bottom. Categories, wishlist, orders, addresses, language, help, sign out.

### 5.8 Search
Auto-focused field, recent searches, trending chips, instant results grouped by products and categories.

### 5.9 Account
Sign in with phone number and OTP, profile, addresses, saved cards (tokens only), notification settings, language (az, en, ru).

## 6. Components

| Component | Spec |
|---|---|
| Primary button | Height 48, radius full, `ink` background, white Inter 600 16, trailing arrow icon optional |
| Orange button | Same, `orange500` background, used on dark and cream bands |
| Pill chip | Height 32, radius full, Inter 600 14, padding 16 |
| Product tile | Radius 24, backdrop colour per product, Anton name, price badge |
| Card | Radius 24, white, `shadow.card` |
| Badge | Min 18, radius full, `orange500`, white Inter 700 11 |
| Input | Height 52, radius 12, 1 px `borderStrong`, focus ring `ink` 2 px |
| Sheet | Radius 24 top corners, grabber, `shadow.sheet` |

## 7. Motion

Discovery may animate: hero auto-advance, marquee, fade-up on scroll (one animation only: translateY 16 to 0 plus opacity, 260 ms, standard easing), button press scale 0.97. Cart and checkout do not animate. Animate `transform` and `opacity` only. Honour reduced-motion.

## 8. Imagery

Photography and cut-out illustrations with saturated flat backdrops. Pets with sunglasses and bold pose. Product pack shots on colour. All product images are uploaded through the admin panel, 4:5 or 1:1, WebP, minimum 1080 px.

## 9. Admin panel look

The admin panel is a separate web app that reuses the same palette and fonts: `ink` sidebar with `orange500` active item, white content area, Anton only for page titles, Inter everywhere else, Iconsax icons. Density is higher than the mobile app, radius 12.

## 10. Checklist for a UI pull request

- [ ] Built from tokens, no hex or font literals
- [ ] Matches the reference band in structure, spacing and type
- [ ] Iconsax icons only
- [ ] Works at 360 and 430 px width, at 1.3x font scale
- [ ] Screenshot attached beside the reference frame
