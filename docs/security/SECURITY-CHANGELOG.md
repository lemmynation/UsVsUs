# Security changelog

## v1.1 | 2026-12-21 PHT

[PR 59](https://github.com/lemmynation/UsVsUs/pull/59), ab677d7. The owner-operated backup runner verified real logical data in isolation. B01 moves from BLOCKED to MITIGATED. M5 measured 1.805 seconds for the second restore and checks. Daily target 24 hours when successful. Independent media, scheduled history and full-service RTO remain open. No application, payment or database schema change.

## v1.0 | 2026-12-20

- Established the verified application snapshot at 9a1cd49 after [#56](https://github.com/lemmynation/UsVsUs/pull/56) and [#57](https://github.com/lemmynation/UsVsUs/pull/57). Imported eight fixes and retained follow-up IDs.
- [#58](https://github.com/lemmynation/UsVsUs/pull/58) introduces the permanent reference and changes regression coverage at 5cee4ad. The same PR addresses A07 at f53bf6d after a real tag check showed a lifetime and withdrawal mismatch. Repository protections were read back separately. Production database changes and payment processing remain outside this release.
- [Evidence chain](AUDIT-INDEX.md) and [open limitations](KNOWN-RISKS-AND-LIMITATIONS.md).

For each change record date, owner role, affected boundaries, finding IDs, implementation commit, PR, tests, exceptions and deployment receipt. Link the current PR for its eventual merge SHA and final checks. Never predict a deployment. Increment the minor version for material controls or infrastructure, the major version for trust-model changes. Preserve previous snapshots in Git.
