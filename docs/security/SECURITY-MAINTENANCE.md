# Incremental security maintenance

Start from the last verified SHA in the [baseline](SECURITY-BASELINE.md) and the latest [release receipt](AUDIT-INDEX.md). Compare changed files, dependencies and provider state. Inspect affected trust boundaries, match IDs in the register and run the relevant tests. Repeat evidence only when affected or stale. Keep mandatory CI intact.

| Cadence | Responsible role | Action and evidence |
| --- | --- | --- |
| Every PR | Contributor and owner | Review diff, secrets, dependencies, permissions, access controls and affected regressions. Run [release gates](SECURITY-RELEASE-CHECKLIST.md). Attach checks and update changelog. |
| Weekly | Operator | Review advisories and CodeQL, failed deployments, availability, cleanup, API errors, volume, unusual joins or restores, latency and usage. Record anomalies privately. |
| Monthly | Owner | Reconcile repository and cloud access, integrations, rules, database roles and grants, Realtime, backups, costs, risk owners and evidence freshness. Update affected baseline rows. |
| Before schema work or expansion | Operator | Reconcile history, rehearse isolated recovery, verify transport and permissions. Confirm hosting terms and cost approval. |
| Before monetization | Owner and independent reviewer | Audit payment design and deployment, provider authenticity, server validation, ownership, replay, recovery, idempotency, refunds, revocation, recovery objectives and eligible hosting. |

Perform a comprehensive reassessment for payments, authentication or authorization changes, database access policy changes, major infrastructure or architecture changes, significant framework upgrades, a relevant Critical or High disclosure, suspected incident or materially stale evidence. Keep public findings redacted. Do not start paid monitoring or an external scheduler without approval.

## Recovery cadence from 2026-12-21 PHT

Daily check Task Scheduler result and Status, including on returning from sleep or logout. Treat missing success over 26 hours as an incident. Weekly verify an older copy and perform an approved offline export. Monthly test portable recovery independently and review seven-day and four-week selection, available disk space, credentials, certificate and provider scope. Rehearse changes before adding Auth, Storage, Vault, new schemas or durable payments. See [recovery](BACKUP-AND-RECOVERY.md).
