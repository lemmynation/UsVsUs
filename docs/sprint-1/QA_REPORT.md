# Sprint 1 QA report

Date: 30 Nov 2026 · Branch `sprint-1-revival` · Windows 10, Node 22.13.

**Every automated test here uses in-memory rooms (`ROOM_STORE=memory`), not Supabase.** Production
(Supabase realtime, Postgres functions, several serverless instances) was not touched; see the smoke
test plan in `NEXT_STEPS.md`. No payment was attempted anywhere; the dev/E2E checkout is the fake
provider.

## Results (final run, all changes in place)

| Check | Result |
| ----- | ------ |
| Lint (`eslint`) | ✅ 0 problems |
| Typecheck (`next typegen && tsc --noEmit`) | ✅ |
| Unit tests (Vitest) | ✅ **434 passed** in 34 files (was 412 in 31; +22 new) |
| E2E (Playwright, dev server, in-memory) | ✅ **73 passed** in 6.9 min (was 65; +8 new): iPhone 14, plus `@layout` specs on a 360×640 Android and iPhone SE |
| Production build (`next build`) | ✅ 24 pages; no Next security notice any more |
| `npm audit --omit=dev` (what ships) | ✅ **0 vulnerabilities** (was 1 critical, 6 high, 8 moderate) |
| `npm audit` (including dev tools) | 12 (9 moderate, 3 high), all inside the `shadcn` CLI's own dependencies; development-only, never shipped |

Task A's own E2E run (dependency upgrade only) reached 65/65 with no failures before it was stopped
early (Task B edits started reloading its dev server); the final run above covers Task A again.

## Task A findings

- **Advisories verified** on GitHub: Next.js GHSA-2464-fhr4-w9xw (critical, RCE via image
  optimization + SVG), GHSA-673q-mjm6-r5xr (critical, RCE in `use cache`), GHSA-p3m5-59mp-jv5r
  (high, Server Actions DoS) — affected ≤ 16.4.0, fixed in 16.4.1; Zod GHSA-mrhx-c7xc-m3w5 (high)
  fixed in 4.6.6. Installed Next **16.4.6** (also clears the moderate ≤ 16.4.4 advisories) and Zod **4.6.7**.
- **Secrets in Git: none.** Only `.env.example` was ever committed. Searching the whole history for
  PayMongo (`sk_live_`, `sk_test_`, `pk_live_`, `whsk_`) and Supabase (`sb_secret_`) key patterns
  finds one match: a fake `sk_test_abcd…` string in `tests/unit/metrics.test.ts` that checks the
  error sanitizer strips keys. `.gitignore` covers `.env`, `.env*.local`, `.env.*`.
- **Payment credentials:** none in Git. The app refuses live keys outside production.
- **Preserved edits:** `docs/sprint-1/preserved-uncommitted.patch` + `git stash@{0}`; re-applied.
- **Branches:** none deleted.

## New regression coverage

Unit:
- `attribution.test.ts` — tag cleaning, referrer host only (no paths), own-site / app referrers =
  direct, cookie round-trip re-cleans user-controlled values, tagged links.
- `growth-metrics.test.ts` — per-source table, visit → room, invite conversion (only joins after a
  share), invite link → join, pack interest, D1/D7/D30 (eligibility, look-back, page views don't
  count), returning players.
- `reveal-cue.test.ts` — which sound plays (hit / streak / miss / Circle silence); all cues short and quiet.
- `wrapped.test.ts` — "X knows Y better 👑" from both sides and on the share card.
- `premium.test.ts` — coming-soon packs without prices when payments are off.

E2E (`sprint1.spec.ts`, multiple isolated browser contexts):
1. Home CTA → Who's playing; "No app to install".
2. Nickname remembered for the next room and still editable.
3. Invite link tagged `?utm_source=invite`, share text says no app needed; full room shrinks the
   invite; Start in the viewport; phone-friendly + axe scan.
4. Round starts by itself with a visible timer, no host tap.
5. Full game → Wrapped: verdict headline (no "win"), Rematch in the viewport, dare copied with
   `utm_source=wrapped&utm_medium=dare`.
6. Mute sticks after a refresh.
7. Dashboard credits a tagged visit and its room to the source (visits, rooms, joins, finished) and
   shows the new metrics; axe scan.
8. A join from an invite link is credited to `invite`.

Existing specs updated: `game.spec.ts` expects the new Wrapped headline. Behaviour kept on purpose
after the first run: the lobby's one-line game pitch for people arriving by link
(`validation.spec.ts`) and the "Your team score" explanation.

## Manual / scripted checks

- `scripts/screenshots.mjs` played a full 2-phone Couple game and a 3-phone Circle game (create,
  join by tagged invite, every round type, reveals, scoreboards, Wrapped, share card, rematch,
  coming-soon pack) against both the dev server and the **production build** with in-memory rooms;
  desktop width (1280) for home and a not-a-member page. 33 screens before and after.
- One scripted run against the production build stopped mid-game and passed on the next two runs;
  this was the script's polling, not the app (no server errors logged). Noted as a script flake.

## Issues found and fixed during the sprint

| Issue | Severity | Fix |
| ----- | -------- | --- |
| Next 16.4.0 critical advisories | Critical | Upgraded to 16.4.6 |
| Page views counted twice in development (React StrictMode runs effects twice) — also affected `landing_view` before this sprint | Low (dev only) | `TrackOnMount` sends once per page view |
| Dare link copy failed when the clipboard is blocked | Low | Falls back to a copy prompt, like the invite |
| "You win! 🏆" next to a low Us Score | UX | Headline says who read the other better |

## Not tested

- Supabase-backed rooms, realtime pings and reactions across devices (production only).
- Real iOS Safari / Android Chrome hardware, in-app browsers (Messenger, Instagram).
- Sound on real phones (Web Audio unlock, silent switch); verified only that it never breaks the game.
- Load and performance under many rooms.
