# Payment handover | NO-GO

**Begin here before future payment development.** Keep gateway processing, premium sales, callbacks and production credentials disabled. Business verification is pending. Approval is one prerequisite. A separate implementation authorization, security assessment and launch decision are mandatory.

## Existing boundaries

Read the [architecture](SECURITY-ARCHITECTURE.md), [register](VULNERABILITY-REGISTER.md), [decisions](SECURITY-DECISIONS.md) and [test inventory](SECURITY-TEST-REGISTRY.md). Preserve A01-A07 and dependency controls D01-D02. Retest admin access, bounded request parsing, same-origin writes, shared recovery budgets, private caching and telemetry redaction. Keep the release-mode denial test intact.

Inspect lib/premium/service.ts, lib/premium/owned.ts, app/api/packs, the room store and migrations. Existing session-bound grants can follow a host into eligible rooms. Recovery checks an existing settled record, pack and device ceiling. Treat legacy recovery references as sensitive. A room view, browser flag, redirect or broadcast cannot authorize ownership. The fake provider is for isolated fixtures. Legacy provider files and historical setup notes carry no production approval.

## Required design and isolated tests

1. Use server-defined catalog, amount, currency, order identity and buyer binding. Confirm final provider state server-to-server. Never collect card data directly. Test spoofed returns, pending, failed, cancelled and mismatched transactions.
2. Verify the current official webhook protocol over the original bounded body, validate freshness, separate test and live environments and enforce durable replay protection. Test invalid, duplicate, delayed and out-of-order delivery, races with returns and retries after timeouts.
3. Design a reviewed migration for unique merchant, provider payment and event identities, an immutable event history, transactional state changes and idempotent grants. Lock concurrent claims, prevent duplicate benefits, reconcile ambiguous states and queue manual review. Test concurrent processing and restart after partial failure.
4. Model refunds, partial refunds, disputes and revocation across device grants, rooms, caches and recovery. Define policy with the owner. Separate revocable recovery credentials from payment references, store only protected verifiers and cap attempts and devices. Test cross-session denial, lost device, replay, expired and revoked recovery and legacy migration.
5. Enforce least privilege, restricted functions, audited administration, no sensitive logging, minimum retention and a documented customer support path. Verify consent, receipts, tax, privacy and refund obligations with qualified advisers.

## Mandatory release evidence

- Owner approval of verified business status, separate project scope, eligible hosting, cost limits, provider access, least privilege, staging isolation and a credential rotation procedure.
- Reconciled schema, demonstrated encrypted recovery and timed restoration, agreed recovery objectives, monitoring, reconciliation, a disable switch and reviewed rollback for both application and data.
- Passing sandbox tests above, full application regression, independent payment audit and closure of blockers. Document residual risks and sign-off privately. Require a separate explicit launch decision before provisioning production payment secrets or enabling traffic.
