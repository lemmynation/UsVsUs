# playusvsus.com — Domain Migration Report

Date: 2026-12-05 (Manila). Branch: `domain-playusvsus`. Status per phase at the end.

## 1. Previous production baseline

| Item                   | Value                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel project         | `us-vs-us` (`prj_kvgzqyRhN0Dl4quNHl98PpSiGa2O`), scope `lemmynation` (`team_QddS2tribgaBpkrQxxXoaAv0`); plan tier not checked                                    |
| Git                    | `lemmynation/UsVsUs`, production branch `main`                                                                                                                   |
| Live URL               | https://us-vs-us-chi.vercel.app (only domain on the project before today)                                                                                        |
| Production deployment  | `dpl_5erdTCQmMdav1ZCNqSXHkAQVYeAp` (commit `76f9f2c`, PR #47), READY 2026-12-05 12:36 UTC                                                                        |
| Server region          | `sin1` (vercel.json)                                                                                                                                             |
| Database               | Supabase "UsVsUs Production" (`cporfhqqcsxovjebzmiv`)                                                                                                            |
| Production env (names) | `CHAIN_REACTIONS`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `ADMIN_TOKEN`, `CRON_SECRET` — all Production only |
| Payments               | Off: no `PAYMONGO_*` or `PAYMENT_PROVIDER` set, so the provider resolves to `none`                                                                               |
| Auth                   | No accounts; anonymous httpOnly `uvu_session` cookie (host-only, no Domain attribute)                                                                            |
| Production data        | 22 rooms (0 open), 0 payments, 0 entitlements, 0 owned packs (read-only query, 2026-12-05)                                                                       |

Vercel CLI auth: `lemmynation` (works). The Vercel MCP connector is not authorized for this scope (403); everything was
done with the CLI (`vercel api`).

## 2. Domain configuration (done)

DNS provider: **Cloudflare** (nameservers `roman.ns.cloudflare.com`, `rihana.ns.cloudflare.com`), account of the
domain owner. The zone had **no records** before; nothing else was touched.

Records added (values from Vercel's `/v6/domains/<d>/config` for this project, all **DNS only / grey cloud**, TTL Auto):

| Type  | Name  | Content                               | Proxy    |
| ----- | ----- | ------------------------------------- | -------- |
| A     | `@`   | `216.198.79.1`                        | DNS only |
| A     | `@`   | `64.29.17.1`                          | DNS only |
| CNAME | `www` | `3c6700107bf5892a.vercel-dns-017.com` | DNS only |

Vercel project domains:

| Domain                    | Setting                              | Verified |
| ------------------------- | ------------------------------------ | -------- |
| `playusvsus.com`          | production                           | yes      |
| `www.playusvsus.com`      | 308 redirect → `playusvsus.com`      | yes      |
| `us-vs-us-chi.vercel.app` | production (unchanged, still serves) | yes      |

Verified from this machine (curl / openssl, 2026-12-05 ~20:45 Manila):

| Check                                     | Result                                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `https://playusvsus.com/`                 | 200                                                                                                            |
| `http://playusvsus.com/`                  | 308 → `https://playusvsus.com/`                                                                                |
| `http://www.playusvsus.com/`              | 308 → `https://www.playusvsus.com/` → 308 → apex                                                               |
| `https://www.playusvsus.com/play/couples` | 308 → `https://playusvsus.com/play/couples` (path kept)                                                        |
| Certificates                              | Let's Encrypt (YE2), CN `playusvsus.com` and `www.playusvsus.com`, valid to 2027-03-05, auto-renewed by Vercel |
| HSTS                                      | present (smoke test)                                                                                           |

Production env added: `APP_URL=https://playusvsus.com` (plain, **Production only**; previews keep their own URLs).
It takes effect at the next production deploy. On its own it does **not** enable payments (unit-tested in
`tests/unit/payment-env.test.ts`: without a PayMongo key the provider stays `none`).

## 3. Application migration

What depends on the site address, and how it behaves now:

| Dependency                                        | How it works                                               | Change needed                                                  |
| ------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------- |
| Link previews, canonicals (`metadataBase`)        | `APP_URL`, else Vercel's production domain, baked at build | Redeploy (APP_URL set)                                         |
| Sitemap, robots, JSON-LD, llms.txt                | `siteOrigin()` = the same, fallback constant               | Fallback now `https://playusvsus.com`                          |
| Invite links, QR codes, share links, Party TV     | `window.location.origin` of the page                       | None: follow the domain the host is on                         |
| Same-origin (CSRF) check                          | compares `Origin` with the request's own host              | None                                                           |
| Session cookie                                    | host-only; set per domain                                  | None (see "Existing players")                                  |
| PayMongo return URLs                              | `APP_URL` (never the Host header)                          | Already set; payments stay off                                 |
| PayMongo webhook                                  | not configured (payments off)                              | Use `https://playusvsus.com/api/payments/webhook` when enabled |
| Auth callbacks, CORS allow-lists, email templates | none exist in the app                                      | None                                                           |
| Supabase                                          | server-side only; no site URL / redirect settings used     | None                                                           |

Code changes on `domain-playusvsus` (not merged, not deployed):

- `lib/site.ts`: fallback origin `https://us-vs-us-chi.vercel.app` → `https://playusvsus.com`.
- Test constants moved to the new host (`tests/unit/seo.test.ts`, `attribution.test.ts`, `same-origin.test.ts`).
- Docs and the live-test config now point at playusvsus.com: `README.md`, `CLAUDE.md`, `docs/launch.md`,
  `docs/playtest.md`, `playwright.live.config.ts`, the December marketing UTM base and the customer restore-code message.

**Existing players.** The `uvu_session` cookie is per host, so a phone moving from the vercel.app address to
playusvsus.com starts a fresh session. Production has no open rooms, no owned packs and no payments, so nothing
is lost today. Paid packs (once payments start) move between addresses with the restore code on `/packs`.

## 4. SEO and marketing readiness

Already on `main` (PR #47, deployed): unique titles/descriptions and canonicals on `/`, `/teams`, `/play/*`,
`/terms`, `/privacy`; schema.org JSON-LD (WebSite, WebApplication, FAQPage); `/llms.txt`; robots.txt with
sitemap; `noindex` on `/packs`, `/party`, `/join/<code>`, `/admin`; robots disallow `/room/`, `/api/`, `/admin/`,
`/dev/`; dynamic OG image.

After the next deploy these all carry `https://playusvsus.com` automatically. Today (before the deploy) the live
link-preview image URL still points at the vercel.app address: the only smoke-test failure (see §6).

Not changed, needs your decision:

- **Brand spelling.** The app, translations and share text say "Us vs. Us"; the domain and your brief say
  "UsVsUs". Renaming touches every language file and share message, so it's left for you to decide.
- **Tagline** "Less scrolling. More playing together." is not used anywhere yet; the home page says "How well do
  you really know your people?". Adopting it is a copy decision.
- `/packs` is "My packs" (noindex) rather than a sales page, so it is correctly out of the sitemap.

## 5. Analytics, Search Console, AdSense

Existing first-party analytics (`lib/analytics/`, events table, `/admin/metrics`) already cover the funnel:

| Asked for            | Event                                      |
| -------------------- | ------------------------------------------ |
| Landing page visited | `landing_view`, `teams_view` (with source) |
| Play button clicked  | `mode_selected`                            |
| Game created         | `room_created`                             |
| Player joined        | `player_joined`, `invite_opened`           |
| Game started         | `game_started`, `chaos_match_started`      |
| Game completed       | `game_completed`, `chaos_match_completed`  |
| Invitation shared    | `invite_shared`, `wrapped_shared`          |
| Returning host       | **missing** (backlog)                      |
| Premium pack viewed  | `premium_pack_viewed`                      |
| Checkout initiated   | `checkout_started`                         |
| Purchase completed   | `purchase_succeeded` (payments off)        |

Properties never carry nicknames, answers, room ids or payment ids (`sanitize.ts`). Vercel Speed Insights runs
in production with room ids masked. No GA4, Google Tag or AdSense code exists, and none was added: no IDs were
given, and GA4/AdSense on an international site need a consent banner (EU/UK) and a privacy-page update.

Manual steps (need your Google account):

1. **Search Console**: add a _Domain_ property `playusvsus.com`; Google shows a TXT record. Add it in Cloudflare
   → DNS → Records (Type TXT, Name `@`, content exactly as Google gives). Verify, then submit
   `https://playusvsus.com/sitemap.xml`. Optionally also add a URL-prefix property for the old vercel.app address
   to watch it drop out.
2. **GA4** (optional; first-party analytics already covers the funnel): create a property + web stream for
   `https://playusvsus.com` and send the Measurement ID (`G-…`). Adding it means a consent banner and a
   `/privacy` update; that is a separate, approved change.
3. **AdSense**: readiness only. Requirements met: own domain, privacy and terms pages, original content.
   Missing: an `ads.txt` (needs your publisher ID `pub-…`), consent management for EU/UK, and a decision on where
   ads may show (never during play; at most on landing pages). Applying is your call.
4. **Vercel Web Analytics**: Speed Insights is on. Web Analytics is not enabled (check its price on your plan first).
   Turning it on is a dashboard setting for you.

## 6. Verification

Local, on branch `domain-playusvsus` (Windows, Node 22):

| Gate                                                       | Command                                      | Exit | Result                                                                                                                         |
| ---------------------------------------------------------- | -------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------ |
| Lint                                                       | `eslint` (ignoring `.claude/`, `marketing/`) | 0    | clean                                                                                                                          |
| Typecheck                                                  | `npm run typecheck`                          | 0    | clean                                                                                                                          |
| Unit tests (incl. security, payment env, SEO, same-origin) | `npm run test`                               | 0    | 38 files, 486 tests passed                                                                                                     |
| Production build                                           | `npm run build`                              | 0    | built                                                                                                                          |
| Formatting (changed files)                                 | `prettier --check <changed files>`           | 0    | clean                                                                                                                          |
| Browser E2E (local, in-memory)                             | `npm run test:e2e`                           | 1    | 90 passed, 1 failed; the failure (host leaves mid-game) passed on its own re-run (exit 0): timing flake under the parallel run |

`npm run check` as a whole exits 1 on this machine only because ESLint also scans `.claude/worktrees/` (other
sessions' local copies, untracked: all ~5,900 errors are there). A clean checkout (CI) doesn't have that folder.

Live, against https://playusvsus.com (production code `76f9f2c`, before the redeploy):

| Check                                                                                       | Exit               | Result                                                                                                    |
| ------------------------------------------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| `node scripts/smoke.mjs https://playusvsus.com`                                             | 0 (1 check failed) | 19/20 pass; the failure is the link-preview image still naming the vercel.app address (fixed by redeploy) |
| Live Playwright suite (`playwright.live.config.ts`, independent browser contexts per phone) | 1                  | 72 passed, 11 failed on the first run                                                                     |
| Re-run of the failures                                                                      | 1                  | 9 Mutation Machine tests + Mind Reader now pass                                                           |

Remaining live failures, all explained:

- 5 Mutation Machine tests + Mind Reader on the first run: `ERR_NAME_NOT_RESOLVED` from this PC's router DNS,
  which hadn't picked up the brand-new domain yet. All passed on re-run.
- `seo.spec` canonical: the live canonical is still `https://us-vs-us-chi.vercel.app` until the redeploy.
- 2 `party.spec` tests: the Party Screen is off in production (`PARTY_SCREEN` not set), by design.
- 2 `sprint1.spec` dashboard tests: they log into `/admin/metrics` with the test admin token, which production
  rightly refuses (same reason `admin.spec` is excluded from live runs).

So on the new domain, real multi-phone games passed end to end: Couple (all three game types), Circle with
host handover, Who's More Likely, Mutation Machine with 2, 3 and 6 phones, rematch, reconnect, refresh mid-game.

Browser checks (built-in browser): `https://playusvsus.com/play/christmas-party` at 375×812 and
`https://www.playusvsus.com/` at 1280×800 (lands on the apex): render correctly, no console errors, no mixed
content. Every public page returns 200 (`/`, the four `/play/*`, `/teams`, `/packs`, `/privacy`, `/terms`,
`/join`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/opengraph-image`); `/packs` and `/admin/metrics` carry
noindex; `/room/` is disallowed in robots.txt.

Production data: untouched apart from the test rooms the live suite and smoke test create (they expire on their own).
No payment was made or enabled.

## 7. Launch readiness and backlog

Small fixes done: none beyond the domain fallback (the SEO PR #47 had already done canonicals, JSON-LD and the
robots sitemap line).

Prioritized marketing backlog (not built):

1. **Redirect the vercel.app address to playusvsus.com** (Vercel → Domains → edit `us-vs-us-chi.vercel.app` →
   redirect 308) once the new deploy passes. Safe today (no open rooms, no owned packs). Ends duplicate
   indexing and puts every shared link on the new domain.
2. **Returning-host event**: one event when a session that hosted before creates a room (session hash only).
3. **Branded short invite link** (`playusvsus.com/j/<code>`): shorter for group chats and TV screens.
4. **Referral tracking on shares**: invite links already carry the share medium; add `utm_campaign` for the
   December campaign (`xmas26`, `ny27`).
5. **Christmas / New Year landing pages**: `/play/christmas-party` exists; a `/play/new-year` page for the New
   Year pack (PR #44) would match the campaign.
6. **Brand decision** "Us vs. Us" vs "UsVsUs" (see §4).
7. Search Console, then GA4 + consent banner if wanted, then AdSense.

## 8. Rollback

- **App**: Vercel → Deployments → promote `dpl_5erdTCQmMdav1ZCNqSXHkAQVYeAp` (or `vercel rollback`).
- **APP_URL**: delete it in Vercel → Settings → Environment Variables (Production) and redeploy; the site falls back
  to Vercel's production domain.
- **Domain**: remove `playusvsus.com` and `www.playusvsus.com` from the project (Vercel → Domains). The vercel.app
  address was never changed and keeps serving.
- **DNS**: delete the two A records and the `www` CNAME in Cloudflare.

## 9. Phase status

| Phase                         | Status  | Why                                                                                                                                |
| ----------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1 Infrastructure audit        | PASS    | Project, env names, DNS, data, payments state recorded above                                                                       |
| 2 Custom domain               | PASS    | Apex + www live, valid certs, HTTP→HTTPS and www→apex 308, old URL still serves                                                    |
| 3 Application migration       | PARTIAL | Done and tested; the live site still bakes the old URL into canonical/OG/sitemap until a production redeploy (needs your approval) |
| 4 SEO / marketing readiness   | PARTIAL | Technical SEO in place (PR #47); brand spelling and tagline need your decision; canonicals switch on redeploy                      |
| 5 Analytics / Google          | PARTIAL | First-party funnel covers all but "returning host"; Search Console, GA4, AdSense need your Google account                          |
| 6 Production verification     | PASS    | Real multi-phone games pass on the new domain; remaining failures are by design or fixed by redeploy                               |
| 7 Commercial launch readiness | PARTIAL | Backlog above; no feature work done, as agreed                                                                                     |
| 8 Documentation               | PASS    | This report, README, launch docs, CLAUDE.md updated                                                                                |

Next steps for you, in order:

1. Approve a production redeploy (merging this branch's PR does it) so canonicals, sitemap and link previews use
   playusvsus.com. Then re-run `node scripts/smoke.mjs https://playusvsus.com`: the link-preview check should pass.
2. Search Console domain property (TXT in Cloudflare), submit the sitemap.
3. Then redirect `us-vs-us-chi.vercel.app` → `playusvsus.com` (backlog 1).
4. Decide "Us vs. Us" vs "UsVsUs".
