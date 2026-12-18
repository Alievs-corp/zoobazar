# ZooBazar motion system

Adapted from IdeaNest's `docs/motion-system.md`. The principles are kept; the budget is tuned for a playful storefront. The mobile app must feel animated, with motion on screen transitions, entries, taps and cart actions, and still stay fast.

## 1. Principles

| Principle | In practice |
|---|---|
| One entry animation | `FadeUp` (translateY 16 to 0 plus opacity) is the only scroll-entry animation. A second one is a design change |
| Motion expresses hierarchy | Stagger encodes reading order: headline, then body, then button, then cards |
| Short and quick | Base 260 ms. Nothing interactive above 600 ms |
| Transform and opacity only | Never animate width, height, top, left or margin |
| Motion decreases as money gets closer | Discovery animates, cart lightly, checkout and payment not at all |
| Reduced motion is respected | With the platform setting on, animations are replaced by plain rendering, not shortened |

## 2. Tokens

From `@zoobazar/design-tokens`: `duration.instant 100`, `fast 180`, `base 260`, `slow 420`; `easing.standard`, `easing.emphasized`; `STAGGER_STEP 50`; `staggerDelay(index)` capped at 300 ms.

## 3. Library

`react-native-reanimated` 4 on mobile, with `react-native-gesture-handler` for sheet and swipe gestures and `expo-haptics` for feedback. Admin uses CSS transitions and `motion` only for dialogs and toasts.

## 4. Pattern catalogue (mobile)

| # | Pattern | Where | Spec |
|---|---|---|---|
| 1 | `FadeUp` | Section headings, hero copy, first screen of each route | 420 ms, `staggerDelay(index)`, once per mount |
| 2 | Hero carousel | Home | Auto-advance 5 s, 420 ms slide with emphasized easing, headline lines reveal with stagger 80 ms, product cut-out parallax at 0.6x scroll speed |
| 3 | Marquee strip | Home | Linear, 30 s loop, UI thread (`withRepeat`), paused under reduced motion |
| 4 | Press feedback | Every `Pressable` | Scale 0.97 in 100 ms, back in 180 ms, light haptic on primary buttons |
| 5 | Screen transitions | Stack navigation | Native stack: push slides from the right, product opens with a shared-element transition from the tile image (260 ms), modal screens slide up |
| 6 | Tab switch | Bottom tabs | Cross-fade 180 ms, active icon swaps to bold variant with a 1.0 to 1.15 to 1.0 scale pulse |
| 7 | Menu sheet | Menu tab | Slides up 320 ms, backdrop fades to 40 %, drag-to-dismiss with spring settle |
| 8 | Product tile sticker wobble | Home shelves | Script accents and badges rotate -2 to 2 deg on a 4 s loop, transform only, off-screen items paused |
| 9 | Add to cart | Product, tiles | Button label swaps with a 180 ms vertical roll, a thumbnail flies along a curve to the cart tab icon (420 ms), the cart badge bounces (spring) and a success haptic fires |
| 10 | Cart line | Cart | Stepper number rolls vertically 180 ms, removed line collapses with opacity then layout transition 260 ms |
| 11 | Skeleton to content | Lists, product | Shimmer translateX overlay while loading, cross-fade 200 ms to content |
| 12 | Count-up | Discount badge, free-delivery progress | 800 ms ease-out; progress bar fills with `scaleX` from the left |
| 13 | Accordion | Product details | Layout transition 260 ms, chevron rotates 180 deg |
| 14 | Pull to refresh | Lists | Native control, medium haptic |
| 15 | Toast | Feedback | Slides down from top 220 ms, auto-dismiss 3 s |
| 16 | Order confirmed | After successful payment | Checkmark path draw 600 ms plus confetti once, success haptic |
| 17 | Wishlist heart | Tiles, product | Scale 1 to 1.3 to 1 spring, fill colour swap, light haptic |
| 18 | Page-level parallax | Product gallery | Image translates at 0.5x scroll speed, clipped |

## 5. Budget per surface

| Surface | Level |
|---|---|
| Home | Full: 1, 2, 3, 8, 12 |
| Shop, search | Moderate: skeleton cross-fade, press feedback, tile entry for the first screen only |
| Product | Moderate: 5, 9, 13, 17, 18 |
| Cart | Light: 4, 9 badge, 10 |
| Checkout and payment | None except button loading state and 150 ms colour changes |
| Order confirmed | One-off celebration (16) |
| Orders, reorder, account | Minimal: press feedback, skeleton cross-fade |
| Admin panel | None beyond 150 ms colour, dialog fade and toast |

Rule: when the user is spending money or doing work, motion decreases; when exploring, it increases.

## 6. Performance

- All continuous motion (marquee, wobble, parallax, carousel) runs on the UI thread through Reanimated worklets
- Lists never animate every item: only the first screenful enters with `FadeUp`, later items render plain
- Pause looping animations when the screen is not focused or the item is off-screen
- Test on a mid-range Android device in a release build before claiming smooth: 60 fps while scrolling Home, no dropped frames when opening a product

## 7. Accessibility

- A single `useReducedMotion` hook reads `AccessibilityInfo.isReduceMotionEnabled` and subscribes to changes; all components consult it
- With reduced motion: no marquee, no wobble, no parallax, no auto-advance, no fly-to-cart; state changes are instant or 150 ms opacity
- Haptics respect the system setting

## 8. Implementation

Reuse from IdeaNest `apps/mobile/src/components/motion.tsx`: `useReducedMotion` and `FadeUp`. New shared components live in `apps/mobile/src/components/motion/`: `PressableScale`, `Marquee`, `Skeleton`, `CountUp`, `Sheet`, `FlyToCart`, `Wobble`, `Celebration`. A screen never imports `react-native-reanimated` animation presets directly; it uses these components.
