# Vercel Web Analytics and production rollback report

6 December 2026, Asia/Manila. Branch `feat/vercel-web-analytics`.

## Change

Vercel Web Analytics was never installed, so its dashboard stayed on "Get Started". It now renders once from
the root layout (`MeasurementControls`), next to Speed Insights, under the same consent as GA4:

| Tool | Runs on | Before "Allow" | After "Allow" |
| --- | --- | --- | --- |
| GA4 | playusvsus.com production only (Preview uses the debug ID, if one is set) | nothing | sandboxed frame, approved UTM labels, gameplay events |
| Vercel Web Analytics | Production and Preview (Vercel separates them) | nothing | page views, masked |
| Vercel Speed Insights | Production | nothing | performance, masked |

Files: `package.json` (`@vercel/analytics` ^2.0.1), `app/layout.tsx`, `components/analytics/measurement-controls.tsx`,
`components/analytics/speed-insights.tsx`, `app/privacy/page.tsx`, `tests/unit/speed-insights.test.ts`.

## Tests

- Typecheck: pass. Lint: 0 errors, 1 old warning in `marketing/tools/check-audio.mjs`.
- Unit: 487 passed (38 files).
- Browser regression: 88 passed, 3 skipped. The 4 simulated-purchase tests were excluded, so payments stayed off.
- GA4 analytics suite (`E2E_ANALYTICS=1`): 3 passed. It covers create, join, start and complete; one completion
  per game; campaign credit kept; private values absent from payloads; decline, withdrawal, Do Not Track, Global
  Privacy Control and blocked cookies; and a blocked tag not breaking play.

## Network checks (local production build with `VERCEL_ENV=preview`)

- Before consent: no analytics requests, no cookies, no measurement frame.
- After consent: one `/_vercel/insights/script.js`, so no duplicate. One page view queued. No GA frame, because no
  GA ID is set outside production, so production GA stays clean.
- What Vercel's script sends: `o` (the URL after `beforeSend`), `dp` (route pattern such as `/room/[roomId]`) and
  `r` (an outside referrer, first view only). No user ID or properties, because `identify` is never called.
- `beforeSend` results: `/room/<uuid>?nick=…` → `/room/[id]`, `/join/ABC234?…` → `/join/[id]`, UTM query dropped,
  `/admin/*` dropped.

## Rollback findings

- GitHub deployment records show the production build of `38628f0` (GA4 merge, PR 50) completed at 13:05 Manila.
- playusvsus.com now serves the favicon build `ef41bd0`. `/icon.svg` returns 200, while `/favicon.ico` and
  `/analytics-frame.html` return 404. So production was rolled back to `ef41bd0` after 13:06.
- First-party events show an `internal_qa` smoke check at 13:06 on `38628f0`: 1 room, 2 joins, 1 start, no
  completion recorded. No `server_error` or `client_error` events were recorded between 12:30 and 15:00. Landing
  views continued without a gap.
- Root cause: **not determined**. The Vercel audit log and runtime logs are needed to confirm who rolled back and
  why. Grant the Vercel connector access to team lemmynation and this can be checked.
- After an Instant Rollback, Vercel stops assigning production domains automatically. Later merges to `main` build
  but do not go live until a deployment is promoted. Promoting a verified deployment turns automatic assignment
  back on. That is safe once that deployment passes the checks below.

## December 6 campaign data

- GA4 received **no** production data on 6 December: its code was live for only a few minutes, and the only use
  in that window was the QA check, which has no production GA path to send to.
- First-party attribution (Supabase `events`) was **not affected**. `xmas_awards_1206` landings: TikTok 1
  (10:00), Facebook 4 (11:00), YouTube 3 (20:00). No campaign visitor created a room. QA traffic is correctly
  labelled `internal_qa`, so it is easy to exclude.

## Before production (owner)

1. Open the Preview (Vercel login) → Allow → Network: requests to `/_vercel/insights/view` with masked `o`.
2. Vercel → Project → Analytics → enable Web Analytics (free tier; no paid add-ons).
3. Confirm `NEXT_PUBLIC_GA4_MEASUREMENT_ID` is set for Production. Optionally set a debug stream ID for Preview.
4. Merge the PR, then promote that `main` deployment. Afterwards: fresh browser on playusvsus.com, Allow, and
   check GA4 Realtime/DebugView with a `utm_source=internal_qa` link.
