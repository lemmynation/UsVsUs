# Sprint 1 changelog

Branch `sprint-1-revival` (from `origin/main` 37dedb3). Uncommitted at the time of writing.

## Task A — Recovery and security

- `package.json`, `package-lock.json`: `next` 16.4.0 → 16.4.6, `eslint-config-next` 16.4.0 → 16.4.6,
  `zod` ^4.6.5 → ^4.6.7, `shadcn` moved to `devDependencies`.
- `components/room/lobby.tsx`, `components/party/connect-tv.tsx`: the two preserved edits from
  `home-redesign` (tab title follows the room's state; TV pairing checks every 1.5 s while a TV is
  connecting). Backup: `docs/sprint-1/preserved-uncommitted.patch` and `git stash@{0}`.

## Task B — Analytics

- **New** `lib/analytics/attribution.ts` — UTM / referrer-host parsing, first-touch cookie format, tagged links.
- `components/analytics/track-on-mount.tsx` — `withSource`: tags the visit and sets the first-touch cookie.
- `app/page.tsx` — `landing_view` carries its source.
- `app/join/[code]/page.tsx` — new `invite_opened` event with its source.
- `lib/analytics/server.ts` — `sourceProperties()` reads the first-touch cookie on the server.
- `app/api/rooms/route.ts`, `app/api/rooms/join/route.ts` — `room_created` / `player_joined` carry the source.
- `lib/analytics/events.ts` — new client events `invite_opened`, `premium_interest`, `premium_price_interest` (the "coming soon" card shows the proposed ₱99; no payment).
- `lib/analytics/metrics.ts` — `growth` section (sources table, visit → room, invite conversion,
  invite link → join, pack interest) and `computeRetention` (D1/D7/D30, returning).
- `app/admin/metrics/page.tsx` — loads 31 days of look-back for retention.
- `components/admin/metrics-view.tsx` — "Growth and retention" section and source table.
- `types/premium.ts`, `lib/premium/service.ts` — `comingSoon` packs when no payment provider is set.
- **New** `components/premium/pack-teaser.tsx` — "Coming soon · I'd play this".
- `components/room/invite-panel.tsx` — invite links tagged `utm_source=invite`.
- `app/privacy/page.tsx` — describes the source cookie and what stays on the phone.

## Task C — Gameplay experience

- `app/page.tsx`, `lib/games.ts` — CTA → `/create?game=quiz`; "no app" line; removed the "Perfect for" chips (`OCCASIONS`).
- `components/room/lobby.tsx` — compact title, pinned Start bar, Leave below it, sound button in game, pack teaser in the rematch lobby, audio unlock.
- `components/room/invite-panel.tsx` — "No app needed" hint, better share text, one-line state when full.
- `lib/typed-before-hydration.ts`, `components/room/create-room-form.tsx`, `components/room/join-room-form.tsx`,
  `components/room/join-code-form.tsx` — remembered nickname (`prefillNickname` / `rememberNickname`).
- `components/game/round-intro.tsx` — auto-start after 6 s, countdown ring, `autoStartIn`, `CountdownRing`.
- `components/game/reveal-moments.tsx` — 1.5 s drumroll with ring and ticks; callouts stamp in.
- `components/game/reveal-screen.tsx` — outcome sound at the flip.
- `app/globals.css` — `stamp-in-soft` animation (covered by the reduced-motion rule).
- **New** `lib/sound.ts` — Web Audio cues, sound setting (off by default), unlock on tap.
- **New** `components/game/sound-toggle.tsx` — sound on/off button + `useAudioUnlock`.
- `lib/game/presentation.ts` — `revealCue`; 2-player Wrapped headline "X knows Y better 👑".
- `components/wrapped/wrapped-screen.tsx` — new order (verdict → plot twist → Rematch → share → details), fanfare.
- `components/wrapped/wrapped-sections.tsx` — hero leads with the roast, compact Us Score; highlight titles.
- `components/wrapped/share-actions.tsx` — "Dare your friends" (tagged link), tagged image share, `dareText`.
- `components/wrapped/share-card.tsx` — roast near the top, plot twist block, invite footer, even spacing.

## Tests and tooling

- **New** `tests/unit/attribution.test.ts`, `tests/unit/growth-metrics.test.ts`, `tests/unit/reveal-cue.test.ts`.
- `tests/unit/wrapped.test.ts` — new headline; `tests/unit/premium.test.ts` — coming-soon view.
- **New** `tests/e2e/sprint1.spec.ts` — 8 scenarios (see QA report).
- `tests/e2e/game.spec.ts` — expects the new headline.
- **New** `scripts/screenshots.mjs` — captures every major screen for before/after.
- `.claude/launch.json` (local, untracked) — `sprint1-prodlike` dev server (memory rooms, payments off).
