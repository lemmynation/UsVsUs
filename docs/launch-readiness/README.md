> Historical planning only. The [security baseline](../security/README.md) supersedes operational and payment instructions here. Keep payments, advertising and premium sales off.

# Us vs. Us — Final commercial launch readiness: owner report

Date: **2 December 2026** · Base: `main` at `27e21bf` · Prepared for: the owner.
Nothing was purchased, published, deployed, merged, or changed in production for this report. Every
production check was read-only.

| File | Covers |
| --- | --- |
| [01-production-safety.md](01-production-safety.md) | A: PR verification, production audit, rollback rehearsal, migration-record repair + risks |
| [02-payments-and-entitlements.md](02-payments-and-entitlements.md) | B: payment/restore-code audit, recovery, refunds, staging payment test |
| [03-business-setup.md](03-business-setup.md) | C: PayMongo 27 Nov rule, DTI/BIR, onboarding, hosting, contact details, support workflow |
| [04-legal-drafts.md](04-legal-drafts.md) | C: Terms, privacy, refund and digital-delivery drafts (**not published**) |
| [05-corporate-events.md](05-corporate-events.md) | E: capacity, staging load test, pack expiry, invoicing, organiser duties |
| [06-marketing-december.md](06-marketing-december.md) | F: 30-day calendar, FB/TikTok/Reels scripts, emails, 4 campaigns, tagged URLs, ₱2,500 ad test |
| [07-analytics.md](07-analytics.md) | G: what the dashboard can/can't separate, scorecard SQL, consent |

Labels: ✅ verified today · ⚠ finding · ❌ missing/blocked · ❓ needs confirmation outside the code.

---

## 1. Verified production status

- ✅ Live at https://us-vs-us-chi.vercel.app, Singapore, 0.14–0.8 s responses, security headers in place.
- ✅ All three merged PRs are live: `/teams` (#36), `/packs` + restore API + migration 14 (#37), occasion
  pages + sitemap + migration 15 (#38). ❓ Exact Vercel deployment ID not readable: the Vercel connector is
  refused (403) for the `lemmynation` team. Check the Production deployment shows commit `27e21bf`.
- ✅ Database healthy (Postgres 17). RLS deny-all on all 21 tables; advisor shows only that intended note.
- ✅ Admin and payment endpoints refuse unauthenticated calls; fake checkout is off; premium is off.
- ✅ `npm run check`: lint, typecheck, **445 unit tests pass**. E2E: see the end of this file.
- Real usage: **0 independent rooms so far** (all 36 rooms since launch are internal or scripted). The
  December targets start from zero.

## 2. Critical blockers

| # | Blocker | Blocks | Owner |
| --- | --- | --- | --- |
| B1 | No DTI registration + BIR 2303 | payments, paid events, invoices, PayMongo activation (30-day rule) | You |
| B2 | PayMongo not verified; website lacks PH address, visible refund policy, business contact | payments | You + me (pages) |
| B3 | Vercel Hobby is non-commercial only | payments, paid ads | You (US$20/mo) |
| B4 | Supabase Free: no backups of payment records | payments, events at scale | You (US$25/mo) |
| B5 | Legal drafts not approved/published (business name, address, refund + delivery policy) | payments, PayMongo review | You approve → I publish |
| B6 | No staging test of real PayMongo checkout or of Supabase under event load | payments; events > 30 people | Your OK to restore the staging project |
| B7 | Refunds don't revoke the restore code (no `refunded` status) | first live sale | Me, ~1 h + a migration (your OK) |

**Not blockers for the free game or organic marketing.**

## 3. Security findings

| Finding | Status |
| --- | --- |
| A PayMongo **test** key on the live site would let test-mode payments unlock real packs | ✅ **Fixed in this branch** (refused when `VERCEL_ENV=production`; unit test) |
| No purchase receipt (`send_email_receipt: false`) | ✅ **Fixed in this branch** (PayMongo now emails a receipt; check in staging) |
| Refunds don't revoke | ⚠ Manual SQL now; proper fix before first sale (B7) |
| Restore codes | ✅ 122-bit random UUID, 10 tries/10 min rate limit, owner-only display, 3-phone cap enforced in SQL |
| Pricing, signatures, webhook idempotency, duplicates, return URLs | ✅ Server-authoritative and tested |
| Admin | ✅ Token-gated, rate-limited login, httpOnly strict cookie; cron/cleanup needs its own secret |
| Secrets | ✅ Only the publishable key reaches the browser. ❓ Confirm in Vercel that the 5 variables are Production-only + Sensitive |
| Migration record | ⚠ Bookkeeping mismatch only; corrected SQL with risks in 01 §4 (needs your yes) |

## 4. Launch checklist

**Free game + organic (this week)**
- [ ] Approve the marketing calendar and the first 5 posts/videos (06)
- [ ] Tag your phones `?utm_source=internal` (07 §1)
- [ ] Do the rollback rehearsal (01 §3), 15 minutes
- [ ] Optional: native Filipino review of one game in each mode
- [ ] Merge this branch (two small payment fixes + these docs) after review

**Consumer payments (target: before 20 Dec, realistic: late Dec / early Jan)**
- [ ] DTI → barangay → mayor's permit → BIR 2303 (03 §2)
- [ ] Domain + support email (recommended)
- [ ] Fill and approve legal drafts (04) → I publish them
- [ ] Vercel Pro, Supabase Pro
- [ ] Approve staging; run the payment test table (02 §5)
- [ ] Approve B7 fix (refund revocation)
- [ ] PayMongo activation and verification, enable GCash/Maya/card/QR Ph
- [ ] Live key, webhook, one real ₱99 purchase + refund (02 §6)

**Corporate**
- [ ] Send E1 to 10 warm contacts (06 §6)
- [ ] Offer free pilots now; paid only after BIR invoices exist
- [ ] Staging load test before selling more than 3 rooms (05 §3)

## 5. Payment readiness

**Code: ready** (after this branch). **Business: not ready.** PayMongo's 27 Nov 2026 rule means a new
Philippine account can't skip business verification and an unregistered (Individual) account is disabled
after 30 days. Realistic path: DTI (same day online) + barangay/mayor's permit (1–7 days) + BIR 2303
(1–5 days) + PayMongo review (around 2 weeks, ❓). **First live sale: late December at the earliest.**

Per ₱99 sale you keep roughly ₱96 by GCash/Maya and about ₱80 by card (fees from Phase 0, ❓ confirm in
your PayMongo dashboard).

## 6. Corporate readiness

- ✅ Concierge flow works: `/teams` inquiry → quote → `grant-pack.mjs` (migration 15 is live).
- ✅ Advertise **max 10 per room**; several rooms for bigger groups.
- ⚠ Event packs **never expire** (a manual grant is a normal purchase; the organiser keeps the pack).
  Recommendation: sell it as "yours to keep", don't build expiry.
- ❌ Not load-tested on a real database. Sell **Small Team (≤ 3 rooms / 30 people)** only until staging
  passes 10 × 10.
- ❌ Can't issue a BIR invoice yet, which most companies need. Before BIR: free pilots and quotes only.

## 7. Localization readiness

| Area | English | Filipino |
| --- | --- | --- |
| Home, create, join, lobby, both games, results, Wrapped | ✅ | ✅ (test fails if a string is missing) |
| Occasion pages, `/teams`, premium screens, `/packs` | ✅ | ✅ |
| Error messages (shown through the translated status cards) | ✅ | ✅ |
| Free questions + Mutation Machine cards | ✅ | ✅ (`content/i18n/fil.json`) |
| **Paid pack questions** (106) | ✅ | ❌ English (labelled; fine for launch) |
| **"Connect a TV" panel in the host's lobby** | ✅ | ❌ English (`components/party/connect-tv.tsx`; Party Screen is off in production, so not visible) |
| Party TV screen | ✅ | ❌ English on purpose (off in production) |
| Legal pages | ✅ | English on purpose |
| A few accessibility labels (`"Connected TVs"`, `"Players"` on the TV) | ✅ | ❌ English, all on the Party Screen (off) |
| Native-speaker review | — | ❓ not done |

Mixed-language rooms: ✅ language is per phone; questions are shared by id, so an English and a Filipino
phone play the same question. Unicode: ✅ nicknames are counted in code points (ñ, emoji safe), emoji in
content limited to Unicode ≤ 12 by a test. Architecture: ✅ English sentence = key, one file per language
(`lib/i18n/fil.ts`, `content/i18n/fil.json`); adding a language is in `docs/phase-5-6/PLAYBOOK.md`. Nine more
languages added (es, id, vi, ceb, ja, zh, ko, th, hi), machine-translated and not yet reviewed.

**Verdict:** ready for the Philippine launch. Translate `connect-tv.tsx` only when Party Screen goes on.

## 8. Marketing assets (all in 06, none published)

30-day calendar (4 Dec–2 Jan), 19 Facebook page posts, 13 TikTok scripts, Reels adaptations, 4 corporate
/ org emails, copy for Christmas Party, Barkada, Couples, Family and Teams campaigns, 19 tagged URLs, asset
and screenshot specs with consent rules, organic strategy, and a ₱2,500 Meta experiment with four stop-loss
rules and no tracking pixel.

## 9. Owner actions required

| # | Action | Time | When |
| --- | --- | --- | --- |
| 1 | Review this branch; say "merge" | 15 min | now |
| 2 | Approve/edit the first week of posts; set up FB page, TikTok, IG | 2–3 h | 3–4 Dec |
| 3 | Tag your phones as internal | 5 min | before posting |
| 4 | Rollback rehearsal | 15 min | this week |
| 5 | DTI online registration | 1 h | **now: it gates everything paid** |
| 6 | Barangay clearance, mayor's permit, BIR 1901 → 2303 | 2–5 days of errands | next 2 weeks |
| 7 | Decide: domain + business email | 30 min | before PayMongo |
| 8 | Fill DTI details into legal drafts; approve publish | 30 min | after DTI |
| 9 | Approve staging project restore (free) | yes/no | after DTI |
| 10 | Approve the B7 refund-revocation migration | yes/no | before live payments |
| 11 | Approve migration-record repair SQL (optional) | yes/no | any time |
| 12 | Vercel Pro + Supabase Pro | 10 min, ~₱2,650/mo | before first sale or ad |
| 13 | PayMongo activation + verification | 1 h + waiting | after 2303 |
| 14 | Send 10 corporate emails | 1 h | 5–9 Dec |
| 15 | Approve ad experiment (only if its preconditions are met) | yes/no | ~15 Dec |
| 16 | Daily: paste the scorecard SQL into the tracking sheet | 5 min/day | from 4 Dec |
| 17 | Optional: allow the Vercel connector team access, so I can verify deployments and logs | 2 min | any time |

## 10. Estimated operating costs

Exchange rate assumed ≈ ₱58 per US$ ❓. Government fees vary by city ❓.

| Item | One-off | Monthly | When |
| --- | --- | --- | --- |
| Vercel Pro | — | US$20 ≈ ₱1,160 | before first sale / ad |
| Supabase Pro | — | US$25 ≈ ₱1,450 | before first sale |
| Staging Supabase | — | ₱0 (free tier, paused when idle) | for tests |
| Domain | ₱700–₱1,500/yr | ≈ ₱60–₱125 | recommended |
| Business email | — | ₱0 (alias) – ₱400 (Workspace) | recommended |
| DTI (city scope) | ≈ ₱530 | — | now |
| Barangay + mayor's permit | ₱1,100–₱6,000/yr | ≈ ₱100–₱500 | now |
| BIR (doc stamp, books, invoices) | ₱1,500–₱3,500 | — | now |
| Bookkeeper / tax filing help (optional) | — | ₱1,500–₱3,000 | from first quarter |
| PayMongo | — | no monthly fee; ≈ 2.5% e-wallet, ≈ 3.1% + ₱13 card | per sale |
| Beta thank-yous | ≈ ₱750 | — | December |
| Paid ad experiment (if approved) | ≤ ₱2,500 | — | mid-December |
| **Total, fixed** | **≈ ₱3,900–₱13,800 once** | **≈ ₱2,800–₱5,600** | |

Break-even on the fixed monthly cost (hosting only, ≈ ₱2,700): about **28 pack sales a month** paid by
e-wallet, or about **6 Small Team events** at ₱499. Income tax (8% of gross above
₱250k/yr if you elect it) is not in these numbers.

## 11. GO / NO-GO

| Decision | Call | Why | Turns GO when |
| --- | --- | --- | --- |
| **Organic marketing** | ✅ **GO** (per-post approval) | Free game is live, secure, tested, bilingual, tracked by source; nothing to sell yet so no business-registration issue | — |
| **Paid advertising** | ❌ **NO-GO** | Vercel Hobby forbids commercial use; zero independent games, so no baseline to compare cost against | Vercel Pro + ≥ 20 independent finished games with ≥ 60% completion + your budget approval (06 §11) |
| **Consumer payments** | ❌ **NO-GO** | B1–B7: no DTI/BIR, PayMongo not verified, website missing required business details, Hobby plan, no backups, no staging test, refund gap | B1–B7 closed and one real ₱99 purchase + refund passes |
| **Corporate events** | 🟡 **GO for free pilots and quotes; NO-GO for paid** | Flow and tooling work; ≤ 10 per room is safe; but no BIR invoice and no real-database load test | BIR 2303 + invoices (paid Small Team ≤ 30 people); staging 10 × 10 pass (Company Event ≤ 100) |

### Honest read on the December targets

- **100 completed independent games:** reachable with the organic plan (that's ~3–4 games a day from a
  standing start), but only if videos land. Track daily.
- **5 paying pack customers:** **at risk.** Payments realistically go live in the last week of December at
  best. Getting DTI done this week is the single biggest lever.
- **1 paying corporate customer:** **at risk** for the same invoice reason; most Christmas parties are booked
  by mid-December. Aim for 1–2 free pilots in December that convert to a paid January event.

---

## Changes in this branch (code)

- `lib/premium/payment-env.ts`: refuse a PayMongo test key on the live site (`VERCEL_ENV=production`).
- `tests/unit/payment-env.test.ts`: test for that guard.
- `lib/premium/paymongo.ts`: `send_email_receipt: true`, so buyers get PayMongo's receipt.
- `docs/launch-readiness/*`: this package.

Neither code change is visible while premium is off in production.

## Tests

- `npm run check`: ✅ lint, typecheck, 445 unit tests.
- `npm run test:e2e`: ✅ 84 of 85 passed in 7 minutes; the 1 failure (`/play/christmas-party` a11y scan,
  mobile) timed out waiting for the page on the dev server's first compile and **passed on re-run**. Flaky
  timing, not a product bug.
- Not run: the live-Supabase E2E (`playwright.live.config.ts`), because it creates about 30 real rooms in
  production. Run it before merging if you want the full pre-merge pass.
