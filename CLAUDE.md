# Contributing to ZooBazar

Rules for anyone, human or agent, working in this repository. They are not suggestions. A change that violates them is rejected in review even if the code is otherwise correct.

ZooBazar is a pet-shop marketplace delivered as a mobile app (Expo / React Native), a web admin panel (React + Vite) and a REST API (Spring Boot). Shoppers browse, pay and reorder; vendors and the shop owner manage everything from the admin panel.

---

## 1. Code only: no comments

**Source files contain code and nothing else.**

- No comments of any kind: no `//`, `/* */`, `/** */`, `#`, `<!-- -->`, no JSDoc, no Javadoc, no `TODO`, no commented-out code
- Names carry the meaning. If something needs a comment to be understood, rename it or extract a function
- Exceptions, all mechanical: license headers are not used; tool directives that a tool requires (`@ts-expect-error` with a reason is forbidden, fix the type instead; `eslint-disable` is forbidden; `// @ts-nocheck` is forbidden)
- Documentation lives in `docs/` and in pull request descriptions, never in source
- CI fails on comments in `apps/**/src` and `packages/**/src` (`pnpm check:no-comments`)

---

## 2. Design lock

**The visual design is fixed by `docs/design-spec.md` and the reference in `docs/design-reference/`.** The finished app must look like the reference video, screen for screen.

- Read `docs/design-spec.md` and `docs/motion-system.md`, and look at `docs/design-reference/frame-*.jpg`, before touching any UI
- Motion follows `docs/motion-system.md`: one `FadeUp` entry, transform and opacity only, no animation in checkout, reduced motion respected. Use the shared components in `apps/mobile/src/components/motion/`, never raw Reanimated presets in a screen
- Every colour, radius, spacing step, font and duration comes from `@zoobazar/design-tokens`. A hex literal in source fails the build
- Never invent a colour, radius, font or tab. If the spec does not cover a screen, derive it from the closest pattern in the spec and say so in the pull request
- A pull request that changes the look of an existing pattern is a design change. Open an issue labelled `type: design-change` and get the lead's approval first
- A UI pull request attaches a screenshot next to the matching reference frame

---

## 3. Git workflow

**Every task follows this sequence. No exceptions.**

```bash
git checkout main
git pull origin main
git checkout -b <type>/<short-description>
git push -u origin <branch>
gh pr create --base main --title "..." --body "..."
```

### Branch naming

`<type>/<kebab-case-description>` with type one of `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `perf`. Good: `feat/cart-checkout-flow`. Bad: `new-stuff`, `diana-branch`, `fix2`.

### Commits

Conventional Commits, in English: `<type>(<scope>): <imperative subject>` with a body that explains why. No period at the end of the subject. Never use `--no-verify`.

### Pull requests

Every pull request must:

1. Link its issue with `Closes #123` or `Part of #123`
2. Carry one `type:` label, at least one `area:` label and one `priority:` label
3. Pass CI
4. Describe what was verified, with the commands that were run
5. Name what was deliberately not done

### Merging

- Merge only when `CI complete` is green. Never bypass a red pipeline
- Squash merge. Delete the branch after merge
- If CI fails, fix the cause. Do not disable or skip a check

Branch protection on `main` requires `CI complete`, an up-to-date branch, resolved conversations, no force pushes and no deletions. The lead reviews pull requests that touch payments, auth, migrations or the design tokens.

---

## 4. Code standards

### TypeScript

- `strict` and `noUncheckedIndexedAccess` are on. Do not weaken them
- No `any`. Use `unknown` and narrow
- Types shared between apps live in a shared package, never duplicated
- All API IDs are UUID strings

### Money

**Never use floating point for money.** The API sends money as a string in minor units' decimal form (`"12.50"`), currency is `AZN`. Use `decimal.js` on the frontends and `BigDecimal` on the backend. Prices, totals, discounts and refunds are computed on the server; the client only displays.

### Backend

- Java 21, Spring Boot, Gradle, PostgreSQL, Liquibase
- Every schema change is a new, reversible Liquibase changeset. `ddl-auto` stays off
- Every payment mutation is idempotent and keyed
- Every privileged action is written to the audit log
- Every response uses the `ApiResponse<T>` envelope: `{ success, message, data }`
- Stock is reserved at checkout and released on payment failure or timeout

### Mobile

- Expo Router, file-based routes under `apps/mobile/src/app`
- Icons come from the Iconsax set only (`iconsax-react-nativejs` on mobile, `iconsax-react` in admin). No other icon library, no emoji as icons
- Fonts are Anton (display), Inter (body) and Caveat (script accents), loaded through `expo-font`
- Server state in TanStack Query, secrets in `expo-secure-store`, cache in MMKV
- Every user-visible string goes through i18n. Languages: Azerbaijani (default), English, Russian

### Admin

- React 19, Vite, Tailwind 4, Redux Toolkit, Radix primitives, Recharts
- Desktop first, usable down to tablet width
- Every list has search, filters, sorting, pagination and CSV export; every form validates on the client and on the server

### Testing

- Money arithmetic, order state transitions, idempotency, stock reservation and permission checks are not optional to test
- A skipped test is a bug nobody filed

---

## 5. Working with issues

Work is tracked on the **ZooBazar** GitHub Project as epics with sub-issues.

- Pick a sub-issue assigned to you, not an epic
- One issue, one branch, one pull request
- If the work grows past the issue, split it
- Issues labelled `status: needs-decision` are blocked on the lead. Do not implement around them
- Ask the lead in the issue thread when something is unclear. Do not guess on payments, auth or the design

---

## 6. For agents

- Read this file, `docs/design-spec.md`, `docs/motion-system.md` and `docs/architecture.md` before starting
- Never commit to `main`
- Never write a comment, in any language, in any file under `apps/` or `packages/`
- Never claim something works without running it. "Typecheck passes" means you ran it and saw it pass
- Report what failed as plainly as what succeeded
- When a rule here conflicts with a habit, the rule wins
