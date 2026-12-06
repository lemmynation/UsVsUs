# Verification evidence

6 December 2026, Asia/Manila. Browser gameplay and analytics tests used a local Next production build, isolated Chromium contexts and the in-memory store. Public SEO checks used read-only requests to the existing deployment. No private production room or Google property was used as a test target.

## Captured HTTP payloads

[Collector transcript](collector-evidence.json) contains the event names and parameters actually received from the three browsers by a Playwright-intercepted HTTP collector. The real application initialized the measurement frame and queued tag commands. A test replacement for Google's script serialized those commands to the local collector. This verifies the app-to-tag boundary, sanitized event data and observed counts. Google's wire encoding, ingestion, DebugView and downstream attribution still require the owner QA stream.

| Check | Observed result |
| --- | --- |
| Create failure then success | First form submission returned 429 and emitted no game_created. Retrying successfully emitted one. A later second room accounts for the second game_created in the transcript. |
| Campaign and invitation | Host entered through the supplied Christmas URL. Two guests opened and refreshed a tagged invitation and joined. Each emitted one invite_opened and one game_joined. Rejoining with the same membership returned alreadyMember. |
| Full multiplayer game | One Circle host and two guests played through all rounds to Wrapped. One game_started and one game_completed came from the host. Guests emitted zero completions. All three reloaded results. |
| Rematch and returning host | A successful rematch emitted one play_again. A second confirmed room creation by the same application session emitted returning_host. Clearing the 30-minute source cookie to simulate session expiry preserved first_source=facebook while session_source became tiktok. |
| Share and premium | One successful invite copy, one corresponding share, and one premium interest tap. The transcript contains two room-specific premium views over both creations. |
| Payload minimization | The finish used /room, fixed title, host role, player count 3, and approved Christmas campaign labels. Tests searched the captured payloads for the actual test room ID, invite code, nicknames, email and fragment markers. No matches or commerce events. |
| Consent | No tag request before opt-in, after decline, with DNT, with GPC, or when cookie writes were blocked. Withdrawal removed the frame and attribution cookies. |
| Early termination and collector failure | A host with the tag request blocked could create and start a quiz. A guest leaving caused an authoritative early end. The guest emitted one game_abandoned and zero game_completed. Reloading the host's results still worked. |

## Verified results

| Check | Result |
| --- | --- |
| TypeScript and build | next typegen, tsc --noEmit and local Next production builds succeeded. |
| Unit tests | 485 passed across 38 files. |
| Standard browser regression | 88 passed. The three analytics tests skipped in this configuration passed in the dedicated QA build. Four checkout success simulations were explicitly excluded. |
| Dedicated QA build | All five selected Chromium tests passed, comprising three analytics tests and two SEO tests. |
| Phone viewport | At the stamp’s widest animation frame, both home and Christmas landing measured clientWidth = scrollWidth = 320 CSS pixels, including the consent choices. |
| Collector capture | 36 requests in the main multiplayer scenario. First-touch Facebook, later-session TikTok and both invite journeys were observed. |
| Headers | Local room and invite HTML emitted noindex,nofollow. Only the static noindex measurement frame allowed SAMEORIGIN embedding and sent no-referrer. The checked game and public pages retained DENY. |
| Staged changes | No private environment files and no matches in a high-confidence secret-pattern scan. |

## Regression and release scope

- The existing unit suite and the attribution coverage ran with Vitest. They cover room and game services, both storage interfaces through mocks or memory, payment guards, scoring and metrics. These tests do not exercise a live Supabase deployment.
- The standard browser suite exercised applicable mobile, small-Android and iPhone-SE projects. Four existing browser scenarios that deliberately complete a simulated purchase were excluded to respect the brief. Cancellation, permission checks and existing payment unit fixtures remained in the regression scope.
- The new analytics suite uses a separate port and debug-only fixture ID, intercepts the external tag in every test context and disables payment credentials. On the ordinary localhost production build, an explicit opt-in followed by an occasion-to-create navigation produced zero tag requests and zero measurement frames. The unit, browser and TypeScript checks exercise different boundaries.
- Source lint excluded the pre-existing untracked .claude worktrees and throwaway local test cache. A plain npm run check traversed generated code inside those worktrees and failed at lint. The app-source lint pass had zero errors and one pre-existing unused import warning in marketing/tools/check-audio.mjs.
- The UTM generator example was executed under V8 against the actual app vocabulary. The supplied golden URL, all six fields and rejection of an email, an unknown campaign and a private destination passed.
- Production SEO and mobile observations are in [ANALYTICS-AUDIT.md](ANALYTICS-AUDIT.md). Actual search indexing, live GA delivery, Looker Studio charts and the bound tracker import remain owner checks. The rollback procedure is in [OWNER-SETUP.md](OWNER-SETUP.md).

## Repeat locally on Windows

Run each browser suite by itself to allow the correct public environment variables to be baked into its build. The Playwright web server supplies the memory store and QA-only configuration.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run lint -- --ignore-pattern '.claude/**'
$env:CI = '1'
$env:E2E_ANALYTICS = '1'
npx.cmd playwright test tests/e2e/analytics.spec.ts --project=mobile --workers=1 --retries=0
$env:E2E_ANALYTICS = '0'
npx.cmd playwright test --grep-invert 'host unlocks Chaos Night|bought once|bought pack restores|unlocks it and plays' --retries=0
```
