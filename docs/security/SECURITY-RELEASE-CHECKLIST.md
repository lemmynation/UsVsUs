# Release gates

Use PASS, PARTIAL, FAIL, BLOCKED or NOT APPLICABLE for each gate. Record each observation, date, environment, revision and evidence source. Require passing applicable checks and a documented disposition for every gap. Stop affected releases on blocking regressions, unresolved Critical or High issues, mismatched revision or failed mandatory checks. A documentation release cannot authorize a commercial launch.

## Before merge

- [ ] Preserve local work, identify the verified base and previous production deployment, check for concurrent changes and use a dedicated branch. Review the entire diff and affected decisions, permissions and data flows.
- [ ] **A. Repository.** Verify M1 in the [registry](SECURITY-TEST-REGISTRY.md). Resolve all discussions. Review the preview and verify every required check from its expected app against the current head. No override or direct push.
- [ ] **B. Database.** Apply M2 and M5 to affected controls. Test isolation, reconnect, recovery and rollback with synthetic fixtures. Obtain separate approval for production writes. Stop schema changes on unexplained drift.
- [ ] **C. Hosting.** Verify M3 including environment separation, protected preview, previous target, costs and eligibility for the intended use. A hosting blocker stops promotion campaigns.
- [ ] **D. Privacy and operations.** Run T9 and M4 for measurement changes, verify policies, health signals, scheduled jobs and incident coverage.
- [ ] **E. Business.** Verify T6 in release mode. No sales, advertising, costs, external services or live credentials without separate authorization. Apply the [payment gates](PAYMONGO-SECURITY-REQUIREMENTS.md) before any payment release.
- [ ] Update affected records, versions, references and regression tests. Exclude private evidence from Git, public, generated routes and deployment artifacts. Confirm no uncommitted release changes.

## After merge

- [ ] Record the actual merge SHA, main CI and provider deployment. Verify the production branch, READY and PROMOTED state, project target, alias, domain certificate, redirect and headers. Compare the released tree to the reviewed head.
- [ ] Smoke-test public navigation, free status, support, consent and disabled purchase presentation. Keep live checks read-only. Review fresh errors and quota changes, then record the private release receipt. Use [rollback](INCIDENT-RESPONSE.md) for critical regressions.
- [ ] Link the PR, checks and promotion receipt in the audit record. Reassess open risks. If verification fails, explicitly withhold the affected verdict.
