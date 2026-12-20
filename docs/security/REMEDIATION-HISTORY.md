# Remediation history

The [register](VULNERABILITY-REGISTER.md) owns status and regression links. Preserve this chronology when reopening an item.

| Date | Revision | Evidence and scope |
| --- | --- | --- |
| 2026-12-20 | [#56](https://github.com/lemmynation/UsVsUs/pull/56) merged 2150fee | a759a6a updated dependencies. f5c6d5a restricted restoration and disabled gateway selection. 3cbbf54 bounded inputs, sessions, origins and caching. 885584f tightened CSP and telemetry. c257c63 aligned information pages. ebd180e added release tests and pinned CI. fbece70 and d67b777 addressed compatibility. |
| 2026-12-20 | [#57](https://github.com/lemmynation/UsVsUs/pull/57) merged 9a1cd49 | 18c2a56 guarded loading. 175f363 finalized static dispatch. Main analysis reported zero results. |
| 2026-12-20 | [#58](https://github.com/lemmynation/UsVsUs/pull/58) | GitHub rules and private reporting applied separately through repository settings. 5cee4ad adds T5 and T7 assertions. f53bf6d corrects cookie duration and cleanup for optional measurement (A07). The PR consolidates guidance and leaves game, database and checkout logic unchanged. |

To verify, inspect each PR's Files changed and checks, map the merge to the deployment and compare the active tree. Track operational follow-up in the private owner package.
