# Security changelog

- 2026-12-26 • growth/public-availability 86917d3. M1/M4. Standard Linux runner on the public repository, no permissions, checkout, secrets, artifacts or player actions. Fixed HTTPS destinations only. The workflow checks visible page markers and reports failures to Actions. Review alongside existing alerts. Disable the schedule by reverting this file if hosting or repository visibility changes.

## v1.0 | 2026-12-20

- Established the verified application snapshot at 9a1cd49 after [#56](https://github.com/lemmynation/UsVsUs/pull/56) and [#57](https://github.com/lemmynation/UsVsUs/pull/57). Imported eight fixes and retained follow-up IDs.
- [#58](https://github.com/lemmynation/UsVsUs/pull/58) introduces the permanent reference and changes regression coverage at 5cee4ad. The same PR addresses A07 at f53bf6d after a real tag check showed a lifetime and withdrawal mismatch. Repository protections were read back separately. Production database changes and payment processing remain outside this release.
- [Evidence chain](AUDIT-INDEX.md) and [open limitations](KNOWN-RISKS-AND-LIMITATIONS.md).

For each change record date, owner role, affected boundaries, finding IDs, implementation commit, PR, tests, exceptions and deployment receipt. Link the current PR for its eventual merge SHA and final checks. Never predict a deployment. Increment the minor version for material controls or infrastructure, the major version for trust-model changes. Preserve previous snapshots in Git.

## 2026-12-21 | Candidate review against a5ea6f9

Engineering and security review. All entries are drafts with no deployment receipt. Use each pull request's current checks for final verification. Earlier snapshots describe released controls only. No migration, permission changes, credential rotation or purchase authorization.

| Candidate | Boundary and review |
| --- | --- |
| [#59](https://github.com/lemmynation/UsVsUs/pull/59) b15151c | B01, S01, S03 · M2 and M5. Local recovery evidence stays private. Full service recovery and owner acceptance are outstanding. |
| [#60](https://github.com/lemmynation/UsVsUs/pull/60) c294c42 | H01, A07, P01 · T9, M3 and M4. External voluntary link after play or FAQ only. Check consent, exact destination, tab isolation and rematch. No payments or rewards. |
| [#61](https://github.com/lemmynation/UsVsUs/pull/61) aa33448 | T2 and T10. Guest guidance and nickname recovery. Server start requirements unchanged. Exercise typed code, direct link, short screens and localized counts. |
| [#62](https://github.com/lemmynation/UsVsUs/pull/62) 51082f6 | T2, T3 and T4. Read deadline and recoverable 5xx, exclusive action lock and host controls. Verify offline catch-up, removal denial, parallel answers and stale state. No automatic write retries. |
| [#63](https://github.com/lemmynation/UsVsUs/pull/63) e646666 | T2 and T5. Assigned count only. Check six-player hidden content, timer, keyboard input, handoff and recap. |
| [#64](https://github.com/lemmynation/UsVsUs/pull/64) 2d05cfb | A07 and P01 · T9, T11 and M4. Server cohort tags, optional random identifiers and reporting deduplication. Check consent withdrawal, privacy signals, untrusted fields and retries. Verify retention and live provider configuration independently. |
| [#65](https://github.com/lemmynation/UsVsUs/pull/65) 2e7172c | T2 and T5. Same-pair turn rotation. Check host-only replay, no duplicates and unchanged pack isolation. No default length change. |
| [#66](https://github.com/lemmynation/UsVsUs/pull/66) bed0709 | T1, T9 and T11. Depends on #64. Server-only aggregate reads after authentication. Require isolated database reconciliation, exclusive owner custody and audit retention review. |
| [#67](https://github.com/lemmynation/UsVsUs/pull/67) a221f18 | T6. Hosted fixture and webhook-only configuration denial checks. Commercial activation stays separately gated. |

Combined local QA uses only synthetic data. Keep authorization, recovery, hosting, release checks, protected previews and an approved rollback target as independent conditions. Revert the report before the collector. No database rollback follows from a code revert.

2026-12-26 | e2571bd | First pick on Barkada and This or That. Choice stays in React memory. Share uses fixed text and a literal public URL only after a tap. No room, query passthrough, player identity, durable storage, schema change or consent change. Two static campaign labels added. Existing hosting hold H01 remains open. See tests/e2e/first-pick.spec.ts for private fallback, width and route coverage. Release through protected review only.
2026-12-26 | Follow-up to #72. Disable practice choices until the client is interactive. No change in transmitted data. Covered by the script-disabled and mobile tests in first-pick.spec.ts.

- 2026-12-26 • growth/finish-audit fa6d998 from c7d08cf. Round scoreboard uses the reveal safe area and existing translated labels. No authorization, persistence, event, cookie or billing changes. Guest has no finish control. The Couple game regression checks host access on a 360 by 640 screen through 15 reveals. Existing room controls and register dispositions remain applicable. PR linked in branch history.

- 2026-12-26 • growth/couple-preview 18d579f from 6e29699. Existing local preview extended to Couples. No transmitted choice, query, user ID or change to cookies, analytics, hosting eligibility or payments. The new first-pick regression asserts identical user-initiated text for both answers, private parameter exclusion and the Couple host route. Existing controls and register unchanged. See protected PR for this branch.

- 2026-12-26 • growth/compact-room-entry fcbf41a from 326357c. Short phone layouts keep the practice action and host link visible. English and Filipino copy distinguishes sharing a question from creating a room. The first-pick layout test covers the Couple and Circle links after an answer. Existing tests still check that choices and private URL parameters stay local. No changes to navigation targets, data collection, consent, guest sessions, authorization, hosting or payment controls. A04, A07, H01 and P01 dispositions stand. Review and rollback use the [protected branch PR](https://github.com/lemmynation/UsVsUs/pulls?q=head%3Agrowth%2Fcompact-room-entry).

- 2026-12-28 [PR #78](https://github.com/lemmynation/UsVsUs/pull/78) c086551. Public operator and proposed pricing copy only. No collection, checkout, credentials, entitlements or gateway changes. All 48 payment environment and premium tests passed.
