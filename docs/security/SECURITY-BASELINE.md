# USVSUS Security Baseline v1.1

## v1.1 recovery delta | 2026-12-21 PHT

On application revision a5ea6f9, [PR 59](https://github.com/lemmynation/UsVsUs/pull/59) adds owner-operated recovery tools (ab677d7). M5 verified a real encrypted snapshot and isolated restore in 1.805 seconds. Daily target 24 hours of potential loss. Off-device recovery and full-service timing remain unverified. The v1.0 observations below retain their original dates.

## Historical v1.0 snapshot

Created and last assessed **2026-12-20**. The verified application is [9a1cd49d9c75166a7c3c13281354a400c6e9afdf](https://github.com/lemmynation/UsVsUs/commit/9a1cd49d9c75166a7c3c13281354a400c6e9afdf), [production deployment record](https://api.github.com/repos/lemmynation/UsVsUs/deployments/8706520848). Vercel reported main, READY, PROMOTED and the [production domain](https://playusvsus.com/) on this SHA. This is the incoming production snapshot. Phase 2 adds a consent fix at [f53bf6d](https://github.com/lemmynation/UsVsUs/commit/f53bf6d1706717cef7a89dd52e462388ec94d547) in [PR 58](https://github.com/lemmynation/UsVsUs/pull/58). Use [release evidence](AUDIT-INDEX.md) for subsequent builds. Never infer the live SHA from a merge.

Each row uses the assessment date above. V means verified within the stated scope. P means partial. B means blocked. Test keys link to the [registry](SECURITY-TEST-REGISTRY.md). Open items are tracked by ID in the [register](VULNERABILITY-REGISTER.md).

| Control and purpose | Implementation | Evidence and boundary |
| --- | --- | --- |
| Keep game state authoritative | app/api, lib/rooms, lib/game, lib/session.ts | V T1, T2. HTTP-only guest credential, hashed lookup, membership, host and phase checks. Possession still matters. |
| Separate administrator access | lib/admin.ts, lib/admin-token.ts | V T1. Server verifies signed seven-day expiry, token change invalidates sessions. Shared operator identity only. |
| Bound input and reject foreign writes | proxy.ts, lib/same-origin.ts, lib/request-body.ts, route schemas | V T3. Full origin and typed inputs. 16 KiB ordinary JSON, 128 KiB drawing envelope, 4 KiB login form. Non-browser authorization remains necessary. |
| Limit abusive volume | lib/rate-limit.ts, restore handler | V T4. Shared budgets on sensitive paths. Local fallback lacks global coordination. |
| Reduce script and cache exposure | next.config.ts, proxy.ts, image handler | V T3, T5. CSP, restrictive framing, browser headers and no-store for private views. Inline bootstrap remains I04. |
| Keep purchases offline and restrict recovery | lib/premium, app/api/packs | V T4, T6 in release mode and isolated fixtures. I01 covers legacy ownership limits. |
| Limit SQL access | supabase/migrations, server store | P T7, M2. 21 live RLS tables, no allow policies, no guest execution on 25 application functions. Reassess grants, transport and schema history S01-S03. |
| Keep broadcasts non-authoritative | lib/realtime, hooks/use-room.ts | P T2, M2. No published app tables in inspected publication. Sender authorization requires provider verification I02. |
| Gate production source | .github/workflows/ci.yml, .github/dependabot.yml, GitHub rules | V M1, T8. Read-back enforces PR and six checks. Configuration remains mutable by repository administrators. |
| Separate previews and production | Vercel project, vercel.json | V M3 at snapshot. Protected preview, production-only project variable scopes reviewed. Eligibility remains H01. |
| Minimize optional tracking | lib/analytics, instrumentation.ts, analytics frame | P T9, M4. Aggregate receipt reviewed. A07 adds pre-init cookie limits and domain cleanup, tested in isolation. Traffic provenance and legal review remain open. |
| Recover data and contain incidents | [Recovery](BACKUP-AND-RECOVERY.md), [response](INCIDENT-RESPONSE.md) | P M5. Isolated restore only. Production recovery B01 and response timing remain unproven. |
| Prevent commercial release before review | [Payment gates](PAYMONGO-SECURITY-REQUIREMENTS.md) | B T6 verifies the freeze only. Future gateway assurance is outstanding. |

The owner maintains provider evidence and release decisions. Contributors update affected controls and tests with each change. See [history](SECURITY-CHANGELOG.md), [audits](AUDIT-INDEX.md) and [remaining limits](KNOWN-RISKS-AND-LIMITATIONS.md). Bump the version on material security or infrastructure changes.
