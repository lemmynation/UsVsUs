# Vercel Web Analytics, December labels and production rollback report

6 December 2026, Asia/Manila. Branch `feat/vercel-web-analytics`, PR 51.

## Changes

1. **Vercel Web Analytics** (`@vercel/analytics` ^2.0.1). It renders once from the root layout
   (`MeasurementControls`), only after "Allow analytics". `beforeSend` masks `/room/<id>` and `/join/<code>` to
   `[id]`, drops query strings and drops unlisted pages. It runs on Production and Preview, which Vercel keeps
   apart.
2. **December 7–13 campaign labels** from marketing's handover, added to `lib/analytics/campaign.ts`: `paid_social`;
   `december_2026`, `december_2026_1207` … `_1213` and `december_validation_2026`; 12 content labels. Nothing was removed.
3. The privacy page now names Vercel Web Analytics (still English only; `LAST_UPDATED` is already 6 December 2026).

GA4 and Speed Insights code is unchanged. All three tools wait for consent:

| Tool | Runs on | Before "Allow" | After "Allow" |
| --- | --- | --- | --- |
| GA4 | playusvsus.com, production build only | nothing | sandboxed frame, approved UTM labels, gameplay events |
| Vercel Web Analytics | Production + Preview | nothing | masked page views |
| Vercel Speed Insights | Production | nothing | masked performance |

## Tests (final code, commit 33c88f0)

- Typecheck: pass. Lint: 0 errors (1 old warning in `marketing/tools/check-audio.mjs`).
- Unit: 490 passed.
  - New: all 29 December tracking links keep exactly their four labels.
  - Paid and organic Facebook stay apart, and every link has its own label set.
  - An unlisted label is still dropped.
  - Web Analytics page views are masked.
- Browser regression: 88 passed, 3 skipped (the GA4 suite, run on its own). GA4 analytics suite: 3 passed. GitHub
  CI `check` and `e2e`: pass. The 4 simulated-purchase tests were excluded locally, so payments stayed off.
  - Gameplay attribution is covered by `analytics.spec.ts` (create, join, start, complete; campaign credit;
    payload minimisation; consent states).
  - Also by `sprint1.spec.ts` ("credits visits, rooms and joins to where people came from" and "joining from an
    invite link is credited to the invite").
- Marketing packager: no "not on the app's allow-list" warning for 2026-12-07 … 2026-12-13.

## Hosted preview checks (us-vs-us-git-feat-vercel-web-analytics, commit 33c88f0)

Opened with the paid Facebook link (`utm_medium=paid_social`, `utm_campaign=december_validation_2026`).

| Step | Observed |
| --- | --- |
| Before consent | Banner shown. No cookies. No analytics script, request or frame. |
| After "Allow" | `uvu_measure`, `uvu_src` and `uvu_session_src` set. Script loaded from the first-party path `/7f6382ae6f342158/script.js` (Vercel v2), then `POST /…/view` returned 200. No GA frame, because Preview is not playusvsus.com, so production GA4 received nothing. No Speed Insights (production only). |
| Payload | `{"o":"https://…/create","dp":"/create","sv":"0.1.3","sdkn":"@vercel/analytics/next","sdkv":"2.0.1"}`. The query `?game=quiz&mode=friends` was dropped. No referrer, user ID, nickname or properties. |
| Room pages | Preview has no database (its Supabase variables are set for Production only), so creating a room returns 500 there. This is by design and was the same before this change. Masking of `/room/<uuid>` and `/join/<code>` was shown with the real `beforeSend` on a Preview-mode build and in unit tests. Vercel's script sends only `o` (after `beforeSend`), `dp` (route pattern) and an outside referrer. |
| "Decline" | Campaign cookies removed (only `uvu_measure` remains). The next navigation sent no page view. |

## Rollback investigation

Sources: Vercel team activity log, project settings, GitHub deployment records and first-party events.

| UTC, 6 Dec | Event |
| --- | --- |
| 04:42 | `ef41bd0` (favicon) built for production: `dpl_AnWbUUrVhnkkYCRBgfEqr27Geha4` |
| ~04:45 | `NEXT_PUBLIC_GA4_MEASUREMENT_ID` **added** for Production via the Vercel CLI |
| 05:05 | `38628f0` (GA4 merge, PR 50) built and assigned to the domains: `dpl_2Pz4EmFJ8gXfaAfuCscYfhmJYHuF` |
| 05:06 | `internal_qa` smoke game on production: 1 room, 2 joins, 1 start, no completion |
| 05:06–05:07 | **Rolled back** via the Vercel CLI from `dpl_2Pz4…` to `dpl_AnWb…` (ef41bd0) |
| 05:07:50 | `NEXT_PUBLIC_GA4_MEASUREMENT_ID` **updated** for Production via the CLI (viewed before and after). No redeploy followed. |

- The `38628f0` bundle had `G-5N18G3RC54` built in (a well-formed ID) and the correct production guard.
- No `server_error` or `client_error` events were recorded, the build was Ready, and landing views continued without
  a gap. So there was no outage.
- **Most likely cause (medium confidence):** the post-deploy smoke check found that the production measurement ID
  was not the intended GA4 web stream. The ID was corrected straight after the rollback, but `NEXT_PUBLIC_*` values
  are fixed at build time, and no build has been made since. Nobody recorded the reason. The stored value cannot be
  read without a Vercel security challenge, and it was not bypassed.
- **Remaining risk:** the corrected ID has not been seen in a build. **Mitigation:** the production candidate is
  built from `main` without going live, and the ID built into its bundle is read and compared with the GA4 stream
  before promotion.
- **Automatic domain assignment:** `autoAssignCustomDomains=false`, set by Vercel at the rollback. It is safe to
  restore once the candidate passes. Promoting the candidate restores it, and later merges to `main` go live
  automatically again.

## December 6 campaign data

- GA4 received **no** production data on 6 December. Code that could send it was live from 05:05 to ~05:07 UTC only,
  and only the QA game used it.
- First-party attribution (Supabase `events`) was **not affected**. `xmas_awards_1206` landings: TikTok 1, Facebook 4,
  YouTube 3. Marketing's handover identifies these as the owner's own checks. No campaign visitor created a room.
  The QA game is labelled `internal_qa`.
- The December 6 links (`utm_medium=social`, `xmas_awards_1206`, `awards_night_20261206`) keep all their labels with
  this change (unit test).

## Channel separation

| Traffic | source / medium |
| --- | --- |
| Facebook organic | facebook / organic_social (Dec 6: social) |
| Facebook paid | facebook / **paid_social**, campaign december_validation_2026 |
| TikTok | tiktok / organic_social |
| YouTube | youtube / organic_social |
| Google search (no tags) | google / organic |
| Other sites | referral / referral |
| Invites | invite / invite |
| QA | internal_qa / referral |

## Promotion procedure (needs the owner's final approval)

1. Merge PR 51 once CI is green. With automatic assignment off, `main` builds a production deployment that does
   **not** take playusvsus.com.
2. Read the GA4 ID built into that deployment's bundle. It must equal the Measurement ID of the GA4 web stream for
   playusvsus.com (GA4 → Admin → Data streams).
3. Owner approves. Promote it: Vercel → Deployments → the `main` deployment → **Promote**, or the Vercel CLI.
4. Within 10 minutes:
   - `curl -I https://playusvsus.com/analytics-frame.html` returns 200.
   - In a fresh browser, open `https://playusvsus.com/?utm_source=internal_qa&utm_medium=referral&utm_campaign=internal_qa`
     and click Allow.
   - Network shows GA `collect` and Vercel `/view`, with no room ID, join code or nickname.
   - GA4 Realtime shows the visit.
5. Rollback if needed: promote `dpl_AnWbUUrVhnkkYCRBgfEqr27Geha4` (ef41bd0) again.
6. Tell marketing the promotion time. Phase 1 labels before it were dropped.
