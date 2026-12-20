# Us vs. Us

**How well do you really know your people?** A mobile-first party game for couples, best friends and
whole friend groups. The host creates a room, shares a link, and everyone plays from their phones — no
app, no sign-up.

The product spec is [`docs/design.docx`](docs/design.docx) (text export: [`docs/design.md`](docs/design.md)).

Read the [security knowledge base](docs/security/README.md), [development rules](AGENTS.md) and [private reporting policy](SECURITY.md) before contributing.

## Status

| Phase              | What                                                                      | State   |
| ------------------ | ------------------------------------------------------------------------- | ------- |
| 0 — Foundation     | Next.js, Tailwind, shadcn/ui, lint/test tooling, env validation, CI       | ✅ Done |
| 1 — Rooms          | Create/join rooms, anonymous sessions, live lobby, invite, host controls  | ✅ Done |
| 2 — Realtime       | Server-run game flow, private answers, reveal sync, presence, reconnect   | ✅ Done |
| 3 — Game engine    | Mind Reader, Who's More Likely, This or That predictions, scoring, badges | ✅ Done |
| 4 — Wrapped        | Us Score, awards, highlight, roast line, 1080×1920 share card             | ✅ Done |
| 5 - Premium        | Coming soon. Existing grants can be restored. Checkout is disabled.        | Off     |
| 6 — Analytics & QA | Error monitoring, metrics dashboard, data cleanup, accessibility pass     | ✅ Done |
| 7 — Beta           | Feedback, shared rate limits, daily cleanup, launch setup, 319 questions  | ✅ Live |
| 8 — Engagement     | One-tap Rematch + series score, reveal drumroll and callouts, reactions   | ✅ Done |

## Run it locally

Requires Node 22+.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase settings the app uses **in-memory rooms** (they reset when the
server restarts), which is enough to try it out. Open the invite link in a second browser profile or an
incognito window to play as a second player.

## Connect an isolated development Supabase project

Never connect tests to production. Use a fresh, disposable database.

1. Create a free project at [supabase.com](https://supabase.com).
2. In the project's **SQL Editor**, run each file in `supabase/migrations/` in name order, then
   `supabase/seed.sql` and `supabase/seed-questions.sql`.
3. Copy `.env.example` to `.env.local` and fill in the Project URL, the publishable key (`sb_publishable_…`)
   and the secret key (`sb_secret_…`) from **Project Settings → API Keys**. `.env.local` is git-ignored —
   never commit it.
4. Restart `npm run dev`. Rooms now persist, and lobbies update instantly via Supabase Realtime
   when broadcast is available. Verify this on your isolated project.

## Premium packs (PayMongo)

Checkout and gateway callbacks are disabled, including when payment credentials are present.
Keep payment settings out of all environments. Existing grants can still be restored.
Only the isolated Playwright suite uses the in-memory fixture. Historical launch instructions for
payments are superseded until business verification, separate implementation and security review.

## Deploying

The beta is live at **https://playusvsus.com** (Vercel and Supabase, free play only). Merging to `main` deploys it. Setup, settings and the
checklist for each release are in [`docs/launch.md`](docs/launch.md). The optional `scripts/smoke.mjs`
creates short-lived rooms and game events. Use only with authorization on the intended target.

## Metrics and data cleanup

Set `ADMIN_TOKEN` (any random string, 16+ characters) to turn on the private dashboard at
`/admin/metrics`: the design doc's decision metrics (activation, completion, invites, shares, replay, paid
conversion), the funnel, and technical health (failed joins, reconnects, payment failures, server timings,
and recent errors from the server and from players' phones, with ids, emails and keys scrubbed). Without the
token the page doesn't exist. Its **Run cleanup now** button applies the retention policy in
`lib/retention.ts` (also described on `/privacy`); a scheduled job can call `POST /api/admin/cleanup` with
`Authorization: Bearer <ADMIN_TOKEN>`.

## Questions

The question bank is plain data in `content/questions/`. To add or change questions, edit the JSON, run
`npm run db:seed-sql` (a test checks the generated SQL is current), then seed an isolated project with `node --env-file=.env.local scripts/seed-questions.mjs`. Production writes require separate approval. Removing a question
from the JSON deactivates it rather than deleting it. The game avoids repeats per group: each new game picks
questions nobody in the room has seen first, then the least- and longest-ago-seen.

## Scripts

| Command               | Does                                       |
| --------------------- | ------------------------------------------ |
| `npm run dev`         | Dev server                                 |
| `npm run check`       | Lint + typecheck + unit tests              |
| `npm run test:e2e`    | Playwright browser tests (in-memory rooms) |
| `npm run build`       | Production build                           |
| `npm run format`      | Prettier                                   |
| `npm run db:seed-sql` | Regenerate the question seed SQL           |

## How it fits together

- `lib/rooms/rules.ts` — pure room rules (player limits, join codes, expiry, who can start/kick)
- `lib/rooms/service.ts` — room use-cases on top of a `RoomStore`
- `lib/rooms/supabase-store.ts` / `memory-store.ts` — storage; races are handled atomically in SQL
- `app/api/rooms/**` — route handlers; the server is the only thing that touches the database
- `hooks/use-room.ts` — keeps a lobby in sync (realtime ping → refetch, with polling fallback)
- `supabase/migrations/` — schema; RLS is enabled with no policies, so the public key can't read tables

See [`CLAUDE.md`](CLAUDE.md) for engineering rules.

## Known limits (beta)

- Room creation, joining, checkout and admin login are rate-limited in the database (shared by every
  server); high-volume calls (room refresh, answers) use a per-server count.
- Rooms expire lazily (they read as expired after 24 h; a game in progress gets 6 more hours to finish).
  Old data is deleted by the daily cleanup job.
- The metrics page reads at most 100,000 events per period (it says so when it hits that).
- Kicked players are blocked per browser session; a new browser/incognito window can rejoin.
