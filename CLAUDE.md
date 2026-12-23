Read [AGENTS.md](AGENTS.md) and the [security index](docs/security/README.md) first. Their mandatory development, documentation and release rules apply to every task.

@AGENTS.md

# Us vs. Us — Engineering Rules

Build a mobile-first social game web app. Follow the product/design document as the source of truth:
`docs/design.docx` (a text export lives in `docs/design.md`).

## Priorities

1. Correct realtime game state.
2. Fast mobile UX.
3. Simple maintainable architecture.
4. Tests for scoring/state/payment logic.
5. Do not add features outside the current phase.

## Engineering constraints

- TypeScript strict mode.
- Keep domain/game logic separate from React UI.
- Server is authoritative for scoring, reveals, entitlements, and game transitions.
- Never trust client payment status or score values.
- Questions are data-driven; do not hardcode question text into components.
- No mandatory user account in MVP.
- Prefer small reusable components over giant page components.
- Validate all external/input data.
- Every database schema change must be a migration.
- Add tests with every scoring/state-machine change.
- Preserve accessibility and reduced-motion behavior.

## Workflow

Before implementing a phase:

1. Inspect relevant existing files.
2. Propose a concise implementation plan.
3. Implement only that phase.
4. Run typecheck, lint, unit tests, and relevant E2E tests.
5. Summarize changed files, tests, assumptions, and remaining issues.

Do not silently refactor unrelated code.
Do not introduce a new dependency unless it materially simplifies the implementation.

## How this codebase works

- **Next.js 16** with `cacheComponents` on. Read `node_modules/next/dist/docs/` before using an API you
  haven't checked. Pages that read cookies, params or the clock render that part inside `<Suspense>` and
  call `await connection()` first (see `app/room/[roomId]/page.tsx`).
- **Domain logic** lives in `lib/rooms/rules.ts` (pure functions) and `lib/rooms/service.ts` (orchestration,
  dependencies injected). No Next.js or Supabase imports there — that is what keeps it unit-testable.
- **Storage** goes through the `RoomStore` interface (`lib/rooms/store.ts`). `SupabaseRoomStore` is real;
  `MemoryRoomStore` is for local dev without Supabase and for tests. Invariants that can race (capacity,
  start, host handover) are enforced atomically in the store — in SQL functions for Supabase. Keep both
  stores behaving the same; when you change one, change the other and the migration.
- **Game flow** (`lib/game/`): `state-machine.ts` is the pure §12 flow (ROUND_INTRO → QUESTION_OPEN → REVEAL
  → … → SCOREBOARD → FINISHED); `service.ts` runs it. Every transition is a compare-and-swap on
  `state_version` (stale = someone already moved it; clients just refetch). Answers are written with
  `submit_response`, which holds a row lock so nothing lands after a reveal. Other players' answers only
  appear in the view during REVEAL — never put them anywhere else.
- **Questions** live in `content/questions/*.json` (validated by `lib/game/questions.ts`). After editing,
  run `npm run db:seed-sql` and apply `supabase/seed-questions.sql`; a unit test fails if it's stale.
  Never delete a question — removing it from content deactivates it, so running games and history survive.
  `question-picker.ts` avoids repeats per group via `question_history` (keyed by session hash).
- **Home & onboarding** (`lib/games.ts`): the home page is game-first (Mind Match = the quiz, Mutation
  Machine = Chain Reactions), then "Who's playing?". Each game's pitch, duration, example and how-to steps
  live there and are reused by the home cards, create page, invite page and lobby — keep them in step with the
  real rules. Old `/create?mode=…` links still mean Mind Match.
- **Game types** (`lib/game/engines.ts`, `scoring.ts`): round lineup per mode, Mind Reader subjects,
  answer validation, and the §7 points table — all pure and unit-tested. Points are locked in at each
  reveal via the idempotent `recordScores` (unique per player per question), after the reveal is saved
  so no late answer can be missed; never compute totals from raw answers. Circle's Who's More Likely is
  anonymous: the view only ever exposes vote counts, never who voted for whom.
- **Wrapped** (`lib/game/wrapped.ts`): built once when the game finishes and frozen in `wrapped_reports`
  (first save wins), so it reads the same for everyone and survives players leaving. Built only from
  locked-in scores plus what reveals already showed; Circle reports carry badge winners and counts, never
  who voted for whom. The share card (`components/wrapped/share-card.tsx`, `next/og`) uses nicknames only,
  members-only route. Satori needs `display: flex` on multi-child elements and sRGB colors (no oklch).
  Mutation Machine has its own Group Wrapped (`lib/chaos/wrapped.ts`), frozen on `chaos_matches.wrapped` when
  the match reaches the recap; the recap (phone and TV), share card and feedback read it. Same rules: locked-in
  points and what the reveals showed, never drawings or who answered what.
- **Premium** is disabled. A local in-memory fixture exists only for isolated tests. Read the [payment handover](docs/security/PAYMONGO-SECURITY-REQUIREMENTS.md) before touching entitlements.
  **Packs follow your phone**: `grant_entitlement` also records `owned_packs` (buyer's session hash → pack), and
  `claimOwnedPacks` copies the host's owned packs (for the room's mode) into the room when a room is created,
  when a new host takes over, and right before a pack game starts. The session cookie lasts ~400 days and is
  renewed on create/join/start/rematch. Every pack must have its own questions for 2 premium games per mode
  (content test). **Restore** (`/packs`): the restore code *is* the payment id, shown only to the owning
  session; `restore_owned_pack` copies ownership to another session, at most `MAX_PHONES_PER_PURCHASE` (3)
  per payment. Never expose a payment id anywhere else (room views, broadcasts, analytics).
- **Analytics & errors** (`lib/analytics/`): events go through `track` (server) / `trackClient`; names are
  whitelisted in `events.ts`. Never put nicknames, answers or raw error text in properties — run messages
  and paths through `sanitize.ts`. Server errors arrive via `instrumentation.ts`, phone errors via
  `/api/errors`; key routes are wrapped in `timed()` (`lib/timing.ts`). `metrics.ts` turns events into the
  §14 numbers (pure, unit-tested) for `/admin/metrics`, which exists only when `ADMIN_TOKEN` is set.
- **Retention** (`lib/retention.ts`): `cleanupExpiredData` deletes long-expired rooms and old history/events;
  paid payment records survive with `room_id` null. `/privacy` quotes the same periods — change both together.
- **Beta (Phase 7)**: feedback after Wrapped is one row per player per game (`saveFeedback` upserts).
  Abuse-prone routes use `isRateLimitedShared` (counted in Postgres via `rate_limit_hit`, keyed by a hash,
  falls back to the local count); chatty routes keep the in-memory `isRateLimited`. See [beta operations](docs/launch.md). Use memory or an isolated database for development. Production changes require separate approval.
- **Engagement** (rematch, reveal moments, reactions): Rematch moves WRAPPED → LOBBY in the same room via the
  atomic `reopenRoom` (`reopen_room` in SQL), so pack unlocks and question history carry over. Streak and
  lead-change callouts come from `lib/game/moments.ts`, the series score from `lib/game/series.ts` (both pure,
  built only from locked-in scores and frozen Wrapped reports). JS effects (drumroll, confetti, buzz) check
  `useReducedMotion`; CSS animations are covered by the global reduced-motion rule.
- **Party Screen (Sprint 2)** (`lib/party/`, `/party`, behind `PARTY_SCREEN=on` + `CHAIN_REACTIONS=on`): a TV
  asks for a code (`POST /api/party`, httpOnly `uvu_display` cookie, only hashes stored); the host types it in the
  Mutation Machine lobby (`POST /api/rooms/<id>/displays`, atomic `approve_party_display`: single use, 5 min,
  max 2 TVs, rate-limited per phone and per room). The TV polls `GET /api/party/me` and listens to the room's
  ping channel without joining presence. Its view comes only from `spectatorView` in `lib/chaos/projections.ts`:
  public data, counts during steps, the current chain in the reveal. Leak tests in `tests/unit/party.test.ts`
  and `tests/e2e/party.spec.ts`. Nothing in a match waits for the TV.
- **Languages** (`lib/i18n/`): the English sentence is the key; wrap new UI text in `useT()` or `<T text>` and add
  it to every dictionary (`fil.ts`, `es.ts`, … one per language in `LANGUAGES`; a unit test fails otherwise; use `msg()` for text picked now and shown later). Pure helpers take a
  `Translate` argument that defaults to English. Chosen per phone, rendered client-side; share cards get `?lang=`.
  Done: home to results, both games, free questions and Mutation Machine cards (`content/i18n/`). Still English: party
  TV, premium screens, legal pages (on purpose), paid pack questions. Everything but Filipino is machine-translated (marked at the top of each file) and
  needs a native speaker's review. Share cards in CJK, Thai and Hindi rely on next/og fetching Noto fonts at render time.
- **Growth & events (Phases 3–4)**: landing pages live in `lib/occasions.ts` (copy only, `/play/<slug>`,
  listed in `app/sitemap.ts`); only promise what the free game does. Each needs its own purpose, free questions (by id)
  and FAQ, never a near-copy; add its path to `reportPath` in `lib/analytics/measurement.ts`. Invoiced events are unlocked with
  `scripts/grant-pack.mjs` (provider `manual`, same `grant_entitlement`). `scripts/load-test.mjs` measures
  capacity against local or staging only, never production. Plans and triggers: `docs/phase-0` … `docs/phase-5-6`.
- **SEO & AI search** (`lib/seo.ts`, `lib/faq.ts`): the home page carries schema.org JSON-LD (site, games, FAQ) and a
  visible FAQ; `/llms.txt` summarises the games, occasion pages and FAQ for AI assistants. All three read the same
  data, so a rule change (players, price, length) means updating `lib/faq.ts` too. Only state what the free game does.
  Public pages use `pageMetadata` (canonical, link preview); private ones stay out via `robots.ts` or `noindex`. Keep public
  text out of `<Suspense>`: crawlers without JavaScript only see the fallback. When public pages change, bump
  `CONTENT_UPDATED` and run `scripts/indexnow.mjs` after the deploy. Owner steps: `docs/seo.md`.
- **Legal pages** (`/terms`, `/privacy`, `components/legal/`): English only. Bump `LAST_UPDATED` when either changes; keep
  the storage, cookie and retention claims true.
- **Preserved pages**: with Cache Components, Next keeps visited pages alive (hidden `<Activity>`), so state
  like "Creating…" survives navigation. Reset in-progress flags in an effect cleanup (see
  `create-room-form.tsx`), and on `pageshow` for pages left via a full redirect (checkout).
- **E2E**: every spec calls `test.afterEach(closeExtraPhones)`, since phones opened with `browser.newContext()` keep
  polling until closed and slow the whole run. Shared helpers live in `tests/e2e/helpers.ts` (`expectAccessible` = axe WCAG A/AA scan,
  `expectPhoneFriendly`). Tag a spec `@layout` to also run it on the small-phone projects.
- **Emoji**: stick to Unicode ≤ 12 (a content test enforces it for questions); newer ones render as boxes
  on Windows 10 and older phones. Use `GradientText` for gradient headings so emoji keep their colors.
- **Anonymous players**: an httpOnly `uvu_session` cookie holds a random token; the DB stores only its
  SHA-256 hash (`lib/session.ts`). All reads/writes go through route handlers in `app/api/`.
- **Cross-site writes**: `proxy.ts` refuses API writes a browser sends for another website (`lib/same-origin.ts`);
  server callers require independent authorization. See the [baseline](docs/security/SECURITY-BASELINE.md).
- **Database access**: server only, via the secret key (`sb_secret_…`, service_role). RLS is on with no
  allow policies. Verify grants separately. See the infrastructure baseline.
- **Realtime**: the server broadcasts a payload-free `room_changed` ping on `room:<id>`; clients refetch
  `/api/rooms/<id>`. Never put room data or answers in a broadcast. The one exception is `reaction`: an
  emoji from the fixed `REACTIONS` list plus the sender's random nonce, sent by the server after
  `/api/rooms/<id>/react` checks membership and phase. Never who sent it. The nudge (`NUDGE` ⏰) rides the same
  event, only while a question is open; phones that haven't answered buzz. `hooks/use-room.ts` also polls as a
  fallback and refetches on reconnect/visibility.
- **Player settings** (`components/settings/settings-menu.tsx`, gear on every page): Sound On/Off and Effects
  Full/Simple/Off (`lib/fx-pref.ts`), per phone. Effects Off = reduced motion (`useReducedMotion` and the CSS rule
  both honour `html[data-fx=off]`, set before paint by a script in `app/layout.tsx`). Speed Insights runs only on
  Vercel and masks room ids/join codes (`components/analytics/speed-insights.tsx`).
- **Touch targets**: buttons default to 44px (`h-11`), large to 56px. Inputs are 48px with 16px text (no
  iOS zoom). Don't shrink these.

## Commands

- `npm run dev` — dev server (in-memory rooms unless Supabase env vars are set)
- `npm run check` — lint + typecheck + unit tests
- `npm run test:e2e` — Playwright (starts its own dev server with in-memory rooms)
- `npm run build` — production build
