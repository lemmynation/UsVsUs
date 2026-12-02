# Sprint 1 — Commercial Revival: implementation plan

Branch: `sprint-1-revival`, created from `origin/main` @ 37dedb3 (the deployed version). Nothing is
committed, pushed, merged or deployed. Payments stay off. No database migration is needed.

Order: Task A (recovery and security) → Task B (analytics) → Task C (premium gameplay feel). Each
task was checked before starting the next.

## Task A — Repository recovery and security

| Step | How |
| ---- | --- |
| Preserve the 2 uncommitted edits | Saved as `docs/sprint-1/preserved-uncommitted.patch` **and** `git stash@{0}` ("audit: lobby tab title + faster TV pairing poll"), then re-applied on the new branch. |
| Compare with origin/main | `home-redesign` and `origin/main` have identical content (PR #21 merged it); the two edits apply cleanly on top. |
| Clean branch | `git switch -c sprint-1-revival origin/main`. |
| Verify advisories | Read the GitHub advisories (GHSA-2464-fhr4-w9xw, GHSA-673q-mjm6-r5xr, GHSA-p3m5-59mp-jv5r, GHSA-mrhx-c7xc-m3w5). All Next.js items are fixed by 16.4.1+ (moderate ones by 16.4.5+); Zod by 4.6.6. |
| Patch | `next` 16.4.0 → **16.4.6** (exact pin kept), `eslint-config-next` → 16.4.6, `zod` → **4.6.7**. |
| shadcn | Moved to `devDependencies`. Only its CSS (`@import "shadcn/tailwind.css"`) is used, at build time; the production build passes. Vercel installs devDependencies for builds. |
| Credentials | Audited by file name and pattern count only (no values printed). See QA report. |
| Secrets in Git | `git ls-files`, full `git log -p` history and `git grep` for PayMongo / Supabase key patterns. |
| Checks | `npm audit`, lint, typecheck, unit, E2E, production build. |
| Branches | None deleted (needs your approval). |

## Task B — Analytics and validation readiness

Privacy rule: no names, no full URLs, no personal data. Everything extends the existing
`events` table and `/admin/metrics`.

| Need | Implementation |
| ---- | -------------- |
| UTM tracking | `lib/analytics/attribution.ts` (pure, tested): `utm_source` / `utm_medium` / `utm_campaign`, cleaned to `[a-z0-9._-]`, max 40 chars. |
| Referrer hostname | Only the host (no path or query), `www.` stripped; our own host and app referrers count as `direct`. |
| Acquisition source | First visit stores a 30-day first-party cookie `uvu_src`. `landing_view` and the new `invite_opened` carry the visit's source; `room_created` and `player_joined` carry the first-touch source (read server-side). |
| Room creation conversion | "Visit → room": room creators ÷ home-page visitors. |
| Game completion / rematch | Already present (decision metrics); unchanged. |
| Invite conversion | Rooms that shared an invite and got a join afterwards; plus invite-link visits → joins. Invite links now carry `?utm_source=invite`. |
| D1 / D7 / D30 retention | `computeRetention`: cohort = people whose first play falls in the window, with a 31-day look-back; Dn = active in `[n, n+1)` days after the first play; only people old enough are counted. Plus "returning" (2+ active days). |
| Premium interest | Payments off ⇒ the rematch lobby shows the mode's packs as **Coming soon** with "I'd play this" (`premium_interest`). Rate = rooms that tapped ÷ rooms shown a pack. No price shown, nothing to buy. |
| Dashboard | New "Growth and retention" section and a per-source table in `/admin/metrics`. |

## Task C — Premium gameplay experience (no new rules or scoring)

| Area | Change |
| ---- | ------ |
| Landing | "Start a game" goes straight to Mind Match → "Who's playing?". The "Perfect for" chips are gone; one line says "Friends join with a link · No app to install". |
| Lobby | Shorter title; invite panel says "No app needed", native share text explains it; once the room is full the invite shrinks to one line; host's **Start** bar is pinned to the bottom of the screen. |
| Nickname | Remembered on the phone (`localStorage`), prefilled on create and join, always editable. |
| Round intro | Starts by itself after 6 s with a visible countdown ring; host can start early. Saves 3 taps per game. Server CAS makes the timer and a tap safe together. |
| Drumroll | 1.2 s → 1.5 s, bigger number with a pulsing ring, a tick per beat. |
| Sound | Synthesized with Web Audio (no audio files, no licensing): tick, round start, hit, streak, miss ("womp"), fanfare. Mute button in the game header, remembered. Only after a tap (browser rule); "ambient" session where supported (follows the silent switch). |
| Reveal feedback | Streak / lead callouts stamp in; a sound per outcome (pure `revealCue`, tested). Circle: only badge winners hear anything. |
| Results | Verdict + roast first, then the "biggest plot twist", then **Rematch** (above the fold), sharing, then the detailed numbers. |
| Conflicting message | 2-player headline now says what the points measure — "Ana knows you better 👑" — instead of "You win! 🏆" next to a low team Us Score. |
| Share card | Roast near the top, plot twist block, "Play free at … · no app needed" footer; sections spread evenly. |
| Bringing people back | "Dare your friends" shares a tagged link (`utm_source=wrapped&utm_medium=dare`); the image share also carries a tagged link. |

Out of scope and not touched: subscriptions, ads, cosmetics, accounts, live payments, new
infrastructure, database rewrites, new scoring or game modes.
