# Security regression inventory

Run from an isolated checkout without production credentials. Use Node 24 and `npm ci --ignore-scripts`. Run `npm run check` for lint, type generation, type checking and all Vitest tests. Then run `npm run build` and `npm run test:security`. Set CI to 1 for built-page Playwright tests. Run `npm run test:e2e` with analytics debug unset, then `npm run test:e2e -- analytics.spec.ts` with E2E_ANALYTICS set to 1 in that process only. Test servers use memory. Do not point them at live services.

Names in the unit column resolve under tests/unit with suffix .test.ts. Browser specs resolve under tests/e2e with suffix .spec.ts unless noted.

| Key | Unit coverage | Browser, tooling or integration expectation |
| --- | --- | --- |
| T1 | admin-token, session-token | admin checks login and logout. Expired, modified and rotated sessions fail. |
| T2 | service, game-service, chaos-service, party, presentation | rooms, game, party, chaos and reconnect cover roles, private projections and resume. |
| T3 | request-body, same-origin | security checks malformed and excessive writes, headers, literal rendering and free-release copy. |
| T4 | rate-limit, premium | tests/security/release.spec.ts verifies one recovery budget across fresh sessions. |
| T5 | wrapped, chaos-wrapped | game and chaos require PNG and no-store for member recaps. game denies a stranger. |
| T6 | payment-env, premium | premium checks isolated grants and restoration. tests/security/release.spec.ts requires checkout, confirmation, callbacks and overrides to stay unavailable. |
| T7 | schema-policy | Verify migration RLS, RPC revocations and pinned definer paths, including replacements. Text checks require M2 and M5 for runtime assurance. |
| T8 | Lockfile and workflows | npm audit and npm audit --omit=dev, inspect npm ls vite semver, run CI Gitleaks and CodeQL, inspect security alerts. CI fails on High or above in npm audit. Triage lower severities too. |
| T9 | analytics-privacy, attribution, metrics | analytics covers consent, blocked storage, withdrawal, deduplication, completion and redaction using mock transport. Check external receipt separately. |
| T11 | evidence, owner-report (candidates #64 and #66) | Test unknown activity, opt-out and withdrawal, event replay, access denial, filters, expiry, missing starts, maturity, suppression and retained counts. Validate restricted data never reaches the browser. |
| T10 | i18n | i18n and CodeQL verify dictionary selection, unsupported codes and translated flows. |

## Manual evidence

These checks need authorized provider state. Keep administrative responses private. Record date, scope, revision, result and gaps.

- M1. Read GitHub effective rules, required app names, bypasses and repository access. Compare actual PR statuses to [required checks](INFRASTRUCTURE-BASELINE.md). Verify a normal merge and main analysis.
- M2. Read permissions and RLS, schema history, function settings, publications, channel configuration and transport. Verify two synthetic sessions and an unrelated observer in an isolated environment. Test grant changes there before seeking approval.
- M3. Match the protected branch and merge SHA to the promoted production domain. Verify TLS, preview access, environment scopes, costs, terms, logs and rollback target.
- M4. Inspect consent before choice, reject, opt in and revoke on desktop and mobile with optional collectors intercepted. Check minimized requests and CSP, then compare aggregated provider reports for a stated time range. For A07 inspect host and domain cookie metadata on fresh and returning visits. Require at most 180 days, no legacy duplicates, no optional hits before consent or after refusal, and no GA or attribution cookies after withdrawal and reload. Preserve game and preference cookies. Track QA separately.
- M5. Follow [recovery](BACKUP-AND-RECOVERY.md). Record the tested artifact, time, consistency and remaining gaps. A clean schema rebuild cannot establish historical data recovery.

### M5 verification | 2026-12-21 PHT

Run scripts/recovery/Test-Recovery.ps1 with synthetic fixtures to check calendar selection, portable key round-trip and tampering. Run Backup then Verify in the private installation. Two task runs restored production data locally. The second took 1.805 seconds for validation and an independent recheck took 1.612 seconds. All 21 application tables and migration history matched counts and content fingerprints, with 25 routines, 49 indexes, access comparisons and zero guest-visible application rows. An altered ciphertext copy failed even with a recalculated SHA-256. VerifyExport on separate media and service cutover are still outstanding.
