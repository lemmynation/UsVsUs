# E. Corporate events

Builds on `docs/phase-4/EVENTS.md` (sales motion, quotes, `grant-pack.mjs`). This file covers what the
readiness sprint asked to verify.

## 1. Advertised capacity

**Up to 10 players per room. Bigger groups: several rooms at once.** The code enforces 10 (`circle` mode
and Mutation Machine), 2 for Couple/Friends. Don't advertise one room for 30+ until the staging test below
passes at that size and the lobby/scoreboard is designed for it.

## 2. What is and isn't measured

| Test | Status |
| --- | --- |
| 3 × 10 and 10 × 10 players, local build, in-memory rooms | ✅ 2026-12-02: all games finished, 0 errors, p95 room fetch 5–9 ms |
| Same against a real Supabase database + Vercel | ❌ **Not run.** No staging project exists, and running it against production is forbidden (it floods real metrics) |
| Reconnection under load | ❌ Not measured (the script doesn't drop phones). Covered functionally by E2E (`connection_restored`, refetch on visibility) |
| Mutation Machine under load | ❌ Script plays Mind Match only |
| Completion rate in real events | ❌ No event has run yet |

## 3. Staging load test (needs your OK; uses the same staging project as the payment test)

1. Staging as in `02-payments-and-entitlements.md` §5 (restored "UsVsUs" project, Preview-only variables),
   plus `RATE_LIMITS=off` on the **preview only** (one test machine creates many rooms; production's limit
   is 10 new rooms a minute per network).
2. Run from your PC:
   ```powershell
   node scripts/load-test.mjs https://<staging-preview-url> --allow-remote --rooms 3 --players 10
   ```
   then `--rooms 5`, then `--rooms 10`. Stop at the first run with errors.
3. During each run, watch Supabase → Reports (database CPU, connections, realtime connections) and Vercel →
   Observability (function duration, cold starts). Write down peaks.
4. Reconnection check by hand: in a 10-phone room (real phones or browser tabs), switch 3 phones to airplane
   mode for 20 s mid-question, back on. Pass: they rejoin the same question within 5 s, no score lost.

**Pass bar to sell "Company Event (up to 100 people, 10 rooms)":** 10 × 10 finishes 10/10, zero non-409
errors, p95 under 800 ms, no Supabase free-tier limit warnings. Until then, sell **Small Team (up to 3
rooms / 30 people)** only.

Free-tier limits to watch ❓ (check Supabase's current pricing page): realtime concurrent connections (about
200 on free), database connections via the pooler, egress. 100 phones each holding a realtime channel is
near the free realtime cap — another reason for Supabase Pro before events.

## 4. Event pack expiry — verified: they don't expire

A manual grant is a normal purchase: `grant_entitlement` unlocks the room and adds the pack to the host
phone's `owned_packs`, with no end date. So the organiser keeps Chaos Night after the event, and a restore
code works on up to 3 phones.

**Recommendation: keep it, and say so.** "Your organiser keeps the pack for future team games" is a selling
point, costs nothing, and avoids building time-boxed entitlements before anyone has paid. Build an "event
pass" with expiry only when a customer wants repeated access across many rooms (trigger in `EVENTS.md`).

## 5. Manual invoicing and fulfilment — verified steps

| Step | Who | Check |
| --- | --- | --- |
| Inquiry from `/teams` (email) | you | reply within 1 business day with the quote table and 2 dates |
| Quote accepted | you | record in the quotes sheet |
| **Invoice** | you | ⚠ A company needs a BIR-registered invoice to expense it. **No BIR 2303 → you can't invoice a company properly.** Before BIR: run free pilots only |
| Payment | customer | bank transfer to the business account, or a PayMongo payment link once verified. Never take card details by email |
| Rooms | organiser | one Circle room per team the day before (they keep their phones as hosts) |
| Unlock | you | `grant-pack.mjs --dry-run`, then for real, per room; split the amount across rooms. ✅ Migration 15 (`manual_grants`) is on production |
| Day-of | you | reachable by phone/Messenger during the event |
| After | you | ask for 3 lines of feedback and permission to quote |

## 6. Organiser responsibilities (send this with the quote)

> **Before the event**
> - One person per team acts as host: a charged phone with mobile data (venue Wi-Fi often fails with 30+
>   phones), the latest Chrome or Safari.
> - A projector or TV with HDMI if you want the QR code on screen (optional).
> - Hosts open their rooms the day before and send us the room codes, so we can unlock the pack.
> - Tell players: 18+ for the spicier pack, nicknames only, no sign-up.
>
> **During**
> - About 10–15 minutes per game. Up to 10 people per room.
> - Players who leave can rejoin with the same link; the game doesn't wait for stragglers.
> - The host can remove anyone who shouldn't be there.
>
> **We provide**
> - Setup help (15-minute call), the unlocked pack, and someone reachable during the event.
> - Wrapped cards to download after each game.
>
> **We don't provide (yet):** custom questions, logos, one combined leaderboard across rooms, attendance
> reports, rooms larger than 10.

## 7. Support requirements on the day

- You (or a named helper) on call for the whole event window, with the production admin page logged in.
- A fallback: if a room breaks, the host opens a new room; you re-run `grant-pack.mjs` for it with a new ref
  (e.g. `INV-2026-001-b`, amount ₱1) and note it in the support log so revenue isn't double-counted.
- After: check `/admin/metrics` for errors during the event window and note them in the support log.
