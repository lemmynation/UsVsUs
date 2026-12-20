# Audit and release evidence

| Date | Scope | Public trace | Private evidence held by owner |
| --- | --- | --- | --- |
| 2026-12-20 | Phase 1 hardening and follow-up | [PR 56](https://github.com/lemmynation/UsVsUs/pull/56), [PR 57](https://github.com/lemmynation/UsVsUs/pull/57), [main CI](https://github.com/lemmynation/UsVsUs/actions/runs/50641366408), [deployment](https://api.github.com/repos/lemmynation/UsVsUs/deployments/8706520848) | Owner handover, audit, finding register snapshot, remediation, tests, deployment verification, payment roadmap and incident response. |
| 2026-12-20 | Phase 2 infrastructure and knowledge base | [PR 58 and merge history](https://github.com/lemmynation/UsVsUs/pull/58), [checks](https://github.com/lemmynation/UsVsUs/pull/58/checks), [production records](https://api.github.com/repos/lemmynation/UsVsUs/deployments?environment=Production) | Executive summary, GitHub, Supabase, recovery, Vercel, analytics, monitoring, owner actions and monetization readiness. |

Phase 1 main CI recorded 506 unit, 100 standard browser, three isolated analytics and two release checks (611 total). Phase 2 adds schema and cookie regression tests plus recap and withdrawal assertions inside existing browser tests. Use the actual CI run for counts and retries. Provider reads and recovery rehearsals are separate evidence.

For each release get the PR merge SHA and main workflow result, select the Production deployment for that exact SHA and inspect its latest status. Match it independently to the live Vercel alias and target. Store the dated final identity and check results in the corresponding private deployment report. This preserves traceability without a second commit that would itself redeploy the site.

Use the [register](VULNERABILITY-REGISTER.md) for current disposition. Original reports are historical evidence only. Request access from the owner through an approved private channel. Never put private reports, administrative responses, deployment credentials, browser traces or production data in this tree.
