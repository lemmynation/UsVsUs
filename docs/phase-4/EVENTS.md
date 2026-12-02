# Phase 4: team and corporate events (concierge MVP)

The brief's corporate packages (Small Team / Company / Enterprise) aren't built as self-serve software.
Each piece gets built when a paying customer needs it. Until then, events are sold and run by hand on top
of what exists. This is the sales motion and the tooling for it.

## What a customer gets today (only claim this)

- One link or QR per room. Everyone plays on their own phone, no app, no sign-up.
- **Up to 10 players per room.** Bigger groups play in several rooms at once (one host phone per room,
  for example one per team), then compare the Wrapped cards.
- Packs unlocked for the event (Chaos Night for Circle rooms), and you help set it up.
- After the game, each room's Wrapped card is downloadable.

Not available yet, so don't sell it: custom questions, logos, one 30–300 person room, a combined
leaderboard across rooms, event reports, scheduled access windows.

## Price to quote (hypothesis, PHP)

| Package       | Quote          | Includes                                                                 |
| ------------- | -------------- | ------------------------------------------------------------------------ |
| Small Team    | ₱499 per event | up to 3 rooms (30 people), Chaos Night unlocked, a 15-minute setup call  |
| Company Event | ₱999 per event | up to 10 rooms (100 people), same as above, you on call during the event |

Say "introductory price". Record every quote and its answer in a sheet (date, company, size, price,
yes/no, reason). That sheet is the demand evidence for Phase 4b.

## Running one

1. **Inquiry** arrives by email from `/teams`. Reply with the table above and two dates.
2. **Payment:** a PayMongo payment link or an invoice once the account is verified, or a bank transfer.
   Never take payment details by email or chat.
3. **Day before:** the organiser opens one room per team on their phones (Circle, room name = team).
4. **Unlock** each room's pack once paid (the room must be open, with its host in it):

   ```powershell
   node --env-file=.env.vercel-production scripts/grant-pack.mjs --room ABC234 --pack chaos-night --amount 499 --ref INV-2026-001 --dry-run
   ```

   Run it without `--dry-run` for real. Split the amount across rooms (for example ₱166 + ₱166 + ₱167),
   so revenue in the database adds up to what was paid. It records a `manual` payment and unlocks the pack
   with the normal `grant_entitlement`. The host's phone then owns the pack (restore code on `/packs`),
   so they can reuse it at the next event.

5. **During:** put each room's QR on the projector. Nothing in a game waits for stragglers. The host
   can remove anyone who isn't supposed to be there.
6. **After:** ask the organiser for 3 lines of feedback and permission to quote them.

Needs migration 15 (`manual_grants`) on production before step 4.

## Capacity: what has been measured

`scripts/load-test.mjs` plays full Mind Match games with every phone polling like the real client
(every 2 s). Run on 2026-12-02 against a local production build with **in-memory rooms** (one Windows
desktop):

| Rooms × players | Games finished | Errors | p95 room fetch | p95 answer | max any request |
| --------------- | -------------- | ------ | -------------- | ---------- | --------------- |
| 3 × 10 (30)     | 3/3            | 0      | 5 ms           | 2 ms       | 48 ms           |
| 10 × 10 (100)   | 10/10          | 0      | 9 ms           | 3 ms       | 113 ms          |

**This proves the app logic and request handling hold up. It does not prove production.** Production adds
Supabase (connections, row locks, realtime channels) and Vercel cold starts. Before you advertise 30+
people, run the same script against a **staging** copy (restored "UsVsUs" project + a Vercel preview with
its variables) with `--allow-remote`. Never run it against production, because it would flood the beta
metrics. Things to watch: Supabase free-tier connection and realtime limits, and the Vercel function
time it uses.

## Phase 4b: build when the triggers are met

| Build                                                          | Trigger                                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Event pass (time-boxed unlock for any room an organiser hosts) | 3 paid events, or one customer asks for repeat use                                 |
| Custom questions (organiser-written, moderated)                | 2 customers ask in writing                                                         |
| Cross-room leaderboard / event results download                | a Company Event sale                                                               |
| Rooms above 10 players                                         | staging load test passes at the target size + a lobby and scoreboard design for 30 |
| Organisation accounts, invoicing, subscriptions                | Phase 6                                                                            |
