> Historical planning only. The [security baseline](../security/README.md) supersedes operational and payment instructions here. Keep payments, advertising and premium sales off.

# Phase 0: commercial readiness audit and roadmap

Date: 2026-12-02 · Branch: `main` at `f2df703` · Nothing was changed, deployed or merged for this audit.

Labels used below: **✅ Verified** (checked today), **📄 Documented** (from repo docs or earlier notes, not
re-checked), **❓ Assumption** (needs evidence).

## 1. Executive summary

Us vs. Us is a working, secure, well-tested party game that is **live but not yet validated**. Since launch
(2026-10-09), production has logged 30 rooms, 18 started games and 5 finished games. Almost all of that is
our own testing. Nobody has tapped "I'd play this" or "I'd pay ₱99" yet, and the planned 3-week public beta
(`docs/sprint-2/CAMPAIGN.md`) **has not started**.

Much of the paid side is already built: host-pays packs, PayMongo checkout with signed webhooks, a
server-checked grant that runs once per room, and packs that follow the phone without an account. What
stops us charging money is **business and legal setup, not code**.

**Recommendation:** do not build accounts, the corporate platform, cosmetics, an admin pricing UI or 18 more
languages yet. Ship the smallest release that can take real money:

> **Free game + the 2 existing packs, real PayMongo checkout, a receipt and restore code, a "For teams"
> inquiry page handled by hand.** Run it alongside the beta campaign. Build more only when real players or
> buyers ask for it.

## 2. What exists today (verified inventory)

| Area                         | State                                                                                                                                                                                                                                         | Evidence                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Production                   | ✅ Live at us-vs-us-chi.vercel.app, HTTP 200 in 0.15 s, region sin1, HSTS / X-Frame-Options / frame-ancestors set                                                                                                                             | `curl` today              |
| Dependencies                 | ✅ `npm audit --omit=dev`: 0 vulnerabilities. Next 16.4.6, Zod 4.6.7 (PR #23 merged)                                                                                                                                                          | run today                 |
| Tests                        | ✅ lint + typecheck + **440 unit tests pass** (35 files). E2E (Playwright, 20 specs) **not run today**                                                                                                                                        | `npm run check`           |
| Games                        | ✅ Mind Match (Couple / Friends, 2 players; Circle, 3–10) and Mutation Machine (3–10, drawing chain), plus rematch, series score, reactions, Wrapped share cards, Party Screen TV                                                             | code                      |
| Multiplayer                  | ✅ Postgres is the source of truth. Compare-and-swap on `state_version`, row-locked answers, ping-only realtime with a polling fallback, host handover                                                                                        | `lib/rooms`, `lib/game`   |
| Database                     | ✅ 13 migrations, RLS on every table with no policies (the browser can't touch tables; the server uses the secret key). Supabase's security advisor reports only that intended "no policy" note                                               | Supabase advisor          |
| ⚠ Migration tracking         | ✅ Production's migration table lists only 4 of 13 (the first 9 were applied through the SQL editor). The schema is complete (`scripts/check-db.mjs`), but `supabase db push` would try to re-run old files                                   | `list_migrations`         |
| Premium                      | ✅ Built, off in production. 2 packs at **₱99** in `content/packs.json`: Date Night (couple) and Chaos Night (circle). `verifyAndGrant` asks PayMongo directly. Duplicate payments are marked for refund. Fake provider for tests             | `lib/premium/`            |
| Payment methods              | ✅ Code requests GCash, Maya, card and QR Ph. Each one must also be switched on in the PayMongo account                                                                                                                                       | `lib/premium/paymongo.ts` |
| Ownership without an account | ✅ Packs follow the buyer's phone (session cookie, about 400 days)                                                                                                                                                                            | `owned_packs`             |
| Languages                    | ✅ English, Filipino and nine machine-translated languages (es, id, vi, ceb, ja, zh, ko, th, hi) through our own small i18n (`lib/i18n`, about 500 UI strings plus content). A unit test fails if a translation is missing. Not reviewed by a native speaker. Party TV, premium screens and paid packs are still English | code, notes               |
| Analytics                    | ✅ Server-side whitelisted events, nothing personal, `/admin/metrics` with the §14 numbers, UTM first-touch attribution, price-interest card                                                                                                  | `lib/analytics`           |
| Legal                        | ✅ `/terms` and `/privacy`. 📄 The operator's legal name is still missing                                                                                                                                                                     | notes                     |
| Growth                       | ✅ Invite links, QR code (`uqr`), share card image, "dare your friends", tagged campaign links                                                                                                                                                | code                      |

### Production numbers since launch (all traffic, mostly the team)

| landing views | rooms | joins | games started            | finished | rematches | invite shares | pack interest / ₱99 taps |
| ------------- | ----- | ----- | ------------------------ | -------- | --------- | ------------- | ------------------------ |
| 79            | 30    | 26    | 18 (+4 Mutation Machine) | 5 (+3)   | 3         | 1             | **0 / 0**                |

Mind Match finished 5 of 18 started games (28%). The data is too thin and too self-generated to judge fun,
retention or price. **Commercial readiness is unproven, not disproven.**

### Items the brief asked about

- **PR #23** (security): ✅ merged and live. Next.js advisories closed, audit is clean.
- **₱99 purchase-intent test**: ✅ live since PR #22. It shows only to Couple and Circle hosts after a
  rematch tap, so it reaches very few people. So far 0 taps from 3 rematches.
- **Vercel rollback verification blocker**: ❓ The repo doesn't describe it. What I could confirm: the Vercel
  connector here returns 403 for the `lemmynation` team, so I can't run or verify a rollback myself. One
  deploy (PR #22) did not auto-deploy and had to be started by hand. **Fix:** you do one rehearsal in the
  dashboard (Instant Rollback to the previous deployment, run `scripts/smoke.mjs`, re-promote, record the
  times in `docs/launch.md`). This takes about 15 minutes of your time.
- **Staging**: ❓ none. Preview builds have no database, and the old dev Supabase project is paused on
  purpose. Local and E2E use in-memory rooms. That's fine until real money flows. Before live payments,
  PayMongo test mode needs a real database (see Phase 1).
- **Uncommitted work**: `docs/sprint-2/` (your campaign plan) and `.claude/` are untracked. Left untouched.

## 3. Hard blockers to taking money (none are code)

| #   | Blocker                                                                                                                                                                   | Owner    | Why                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------- |
| B1  | **Vercel Hobby is non-commercial only.** Move to Pro (US$20 per member per month) before the first sale                                                                   | You      | [Vercel Hobby docs](https://vercel.com/docs/plans/hobby)       |
| B2  | **PayMongo account verified**, with the payment methods switched on. Needs a registered business (DTI sole proprietorship at minimum) ❓ check their current requirements | You      | earlier notes: no registered business yet                      |
| B3  | **Operator legal name and refund policy** on `/terms`, plus a support contact                                                                                             | You + me | DPA / consumer-law basics. Not legal advice; get it reviewed   |
| B4  | **Purchase recovery** if the cookie is lost (new phone, cleared browser, Messenger in-app browser)                                                                        | Me       | Without it, the first "I paid but lost it" message costs trust |
| B5  | Do one real ₱1–₱99 test purchase end to end, then refund it                                                                                                               | You      | Only a live charge proves the flow                             |

## 4. Challenging the master brief

| Brief asks for                                                        | Recommendation                                                                                                                                              | Reason                                                                                                                                                                                                              |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accounts with Google OAuth + email, profiles, history                 | **Defer.** Restore by receipt code + email for now (B4)                                                                                                     | Packs already follow the phone. Accounts add GDPR/DPA deletion work, support load and a sign-up wall, all before anyone has paid. Build them when lost-pack support requests show up                                |
| ₱49 packs, ₱79 Chaos, ₱199 bundle                                     | **Keep ₱99, test one change at a time**                                                                                                                     | Card fees: ₱49 by card loses about ₱16.7 (34%) to PayMongo (3.125% + ₱13.39, plus VAT). GCash loses about ₱1.2. With zero price data, cutting the price only guesses. A bundle needs at least 3 packs to make sense |
| Admin UI for prices and products                                      | **Defer.** Prices stay in `content/packs.json`, edited by PR                                                                                                | One owner, two SKUs. A PR is the admin UI and leaves an audit trail for free                                                                                                                                        |
| Corporate Small Team (30 players), scheduling, branding, org accounts | **Concierge first:** a "For teams" page with a contact form. Run events by hand (you create the room, grant the pack with an admin script, send an invoice) | Rooms hold at most **10 players** today. 30 needs load testing and a larger lobby/scoreboard design. Build it after **one paid corporate event** proves people want it                                              |
| next-intl, BCP 47 routing, RTL, 18 languages, hreflang                | **Keep our i18n.** Get Filipino reviewed by a native speaker. Add Cebuano only if the data shows demand                                                     | The current system is tested and small. Switching libraries buys nothing until a third language exists. RTL waits until Arabic is a real target                                                                     |
| Mixed-language rooms                                                  | ✅ **Already works** for UI and translated free questions (language is per phone, and question ids are shared)                                              | Only paid-pack translations are missing                                                                                                                                                                             |
| Multi-currency, regional pricing                                      | **Defer.** PHP only                                                                                                                                         | PayMongo charges PHP. Foreign cards cost +1%. No foreign demand yet                                                                                                                                                 |
| Cosmetics inventory                                                   | **Defer**                                                                                                                                                   | Cosmetics need retention first. The design notes already exist in `docs/usvsus-4/09-cosmetics-and-rewards.md`                                                                                                       |
| GA4 / Meta Pixel                                                      | **Don't add**                                                                                                                                               | First-party analytics already covers the funnel without a consent banner. Add a pixel only for paid ads, and add consent with it                                                                                    |
| Agent "studio" with 9 specialist roles                                | One lead plus subagents only for parallel research or review                                                                                                | The codebase is small, so many hand-offs cost more than they save                                                                                                                                                   |

## 5. Smallest commercially viable release (MCR)

**In scope:**

1. Payments on: PayMongo **test mode** first, on a staging Supabase project, then live after B1–B5.
2. Receipt page + **restore code** (shown after purchase, plus the email PayMongo already collects).
   "Restore purchase" on the pack card copies the pack to `owned_packs` for this phone.
   One migration and unit tests.
3. **Price card shown to every host in the lobby** (not only after a rematch) so the ₱99 test reaches more
   people. Hosts see it once per game, never during play.
4. `/teams` page: what a hosted event looks like, "up to 10 per room, several rooms", plus an inquiry form
   (stored, rate-limited, no account). Manual fulfilment.
5. Refund and support section in `/terms`. Fill in the operator name.
6. Translate the premium screens into Filipino (pack questions stay English, labelled).

**Out of scope:** accounts, corporate self-serve, cosmetics, new modes, new languages, admin CRUD, subscriptions.

**Success gate (from the brief, adjusted to be measurable):** in 30 days, 100 finished games from
independent sources, at least 20 pack-interest taps, **at least 5 real purchases**, and at least 1 corporate
inquiry that turns into a paid event. Miss them: fix whatever the beta interviews found before building more.

## 6. Roadmap and effort

Hours are solo developer + AI assistance. They're estimates with roughly ±50% uncertainty.

| Phase                       | Contents                                                                                                                                                       | Dev hours   | Your time                     | Gate to next                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------- | --------------------------------------------------------------- |
| **1. Free product ready**   | Rollback rehearsal, repair migration tracking, E2E run + live-Supabase run, fixes from the moderated sessions, native Filipino review, start the beta campaign | 10–20       | 15–20 h campaign (as planned) | Beta targets in `VALIDATION.md` met, or met after one fix round |
| **2. Consumer money (MCR)** | Items 1–3, 5, 6 above, staging DB, sandbox E2E, one live test purchase                                                                                         | 20–30       | B1–B5: 1–3 weeks of paperwork | 5 paying customers, no lost-purchase incidents                  |
| **3. Acquisition**          | Campaign landing pages (couples, barkada, Christmas parties), SEO metadata, referral tag on share cards (already partly done through `uvu_src`)                | 10–15       | content + posting             | Cost per finished game known                                    |
| **4. Corporate MVP**        | Only after 1 paid concierge event: event pass (time-boxed entitlement), custom questions, 30-player rooms **after a load test**                                | 40–60       | sales                         | 3 paid events                                                   |
| **5. International**        | Reviewed languages by demand, regional pricing, international provider check                                                                                   | by language | reviewers                     | demand in data                                                  |
| **6. Scale**                | Accounts, subscriptions, cosmetics, more modes                                                                                                                 | —           | —                             | validated revenue                                               |

Item 4 of the MCR (`/teams` inquiry page, about 4 h) can ship in Phase 1 to start testing B2B demand early.

## 7. Running costs (monthly, before revenue)

| Item              | Cost                                                                                          | Note                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Vercel Pro        | US$20 (about ₱1,150)                                                                          | required to charge (B1)                                                       |
| Supabase          | ❓ check the current plan. Free tier pauses inactive projects; Pro is US$25                   | production must never pause once people are paying                            |
| Staging Supabase  | free tier, paused when idle                                                                   | only for payment testing                                                      |
| PayMongo          | no monthly fee. Per ₱99 sale: GCash about ₱2.5, Maya about ₱2.2, card about ₱18.5 (incl. VAT) | [PayMongo pricing](https://paymongo.com/pricing) ❓ confirm in your dashboard |
| Domain (optional) | about ₱700/yr                                                                                 | `.vercel.app` hurts trust at checkout                                         |
| Beta thank-yous   | about ₱750 once                                                                               | from CAMPAIGN.md                                                              |

Break-even on Vercel + Supabase Pro (about ₱2,600 a month) is about **28 pack sales a month** paid by GCash.

## 8. Security and privacy summary

✅ No known vulnerable dependencies. Security headers are set. The browser can't touch tables (RLS deny-all).
Payments are re-checked with the provider, never taken from the client or a webhook body. Webhook signatures
are verified. Rate limits are shared in Postgres. Nothing personal goes into analytics.
**Open:** the private security follow-ups you keep outside the repo (📄 Sprint 2 plan says do them before
payments). Webhook replay window ❓ (check that the timestamp tolerance in `paymongo-signature.ts` holds when
payments go on). DPA compliance claims need a professional review before you register as a business.

## 9. Market notes (verified vs assumed)

- ✅ Jackbox: the host buys once (US$9.99–34.99) and everyone else plays free on their phone. That's the
  same host-pays model we use ([Jackbox about](https://jackboxgames.com/about/), [Steam via weekend.com](https://www.weekend.com/post/jackbox-price)).
- ✅ PayMongo supports GCash, Maya, cards and QR Ph with no monthly fee ([pricing](https://paymongo.com/pricing),
  [developer fees](https://developers.paymongo.com/docs/fees-and-rates)).
- ❓ Kahoot and Gartic Phone pricing and corporate offers weren't verified in this pass. Research them in
  Phase 3, when it shapes the `/teams` pitch.
- ❓ Filipino willingness to pay ₱99 for a digital party pack: no evidence yet. This is the main
  hypothesis the MCR tests.

## 10. Approval requested

1. **Approve the scope cut** in section 4 (defer accounts, corporate self-serve, cosmetics, admin UI, new
   languages).
2. **Approve Phase 1** (about 10–20 dev hours): rollback rehearsal (your clicks), migration-tracking repair
   (writes to production's migration table only: needs your separate yes), full E2E, `/teams` inquiry page,
   then start the beta campaign.
3. **Your parallel paperwork:** business registration → PayMongo verification, Vercel Pro, operator name.

Nothing gets merged, deployed, published or paid for without a separate yes for that action.
