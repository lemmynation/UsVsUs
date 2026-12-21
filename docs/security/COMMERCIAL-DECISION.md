# Commercial activation decision

**NO-GO for selling packs, accepting checkout or activating paid acquisition.** No prices, provider settings, credentials, entitlements or advertising changed in this review. The existing [payment handover](PAYMONGO-SECURITY-REQUIREMENTS.md) governs any future payment work.

## Independent decisions

| Proposal           | Evidence and next decision                                                                                                                                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep gameplay free | The runtime premium service selects only an isolated in-memory fixture. Production and hosted previews must never initialize a gateway. Keep the free catalog usable without a pack.                                                                                                          |
| Voluntary support  | Review #60 independently for H01, B01, consent and release approval. The external destination confers no benefit. A click does not establish a donation. Verify that privacy, terms, refund and support copy distinguish third-party contributions from in-game purchases before publication. |
| Learn about demand | Record exposure, interest and price interest separately. Keep existing prices and avoid implying a purchase was made. Clear attribution and exclude internal tests before deciding whether to invest. Never import raw payment or donor data into analytics.                                  |
| Provider sandbox   | Requires a separate owner decision on project, test identities, cost ceiling and controller access after hosting, business status, recovery and schema reconciliation. No live secret, entitlement or paid transaction belongs in testing.                                                    |
| Live sales         | Require an independent security assessment, signed business and consumer policy decisions, owner launch authorization and rollback rehearsal. A successful sandbox does not authorize release.                                                                                                |

## Evidence required for a future review

1. Preserve the runtime lock. A settings parser, legacy provider class or callback path is insufficient evidence of an enabled or safe gateway. Test hosted flags, missing configuration, valid and malformed callbacks, cancellations and timeout recovery in isolation.
2. The existing service checks provider amount, currency and linkage and records provider events. Verify webhook freshness, environment isolation, durable uniqueness, concurrent callbacks and return races, and reconciliation after a crash between event receipt and granting. Document exact ledger invariants. Recheck current provider instructions at implementation time.
3. Model ownership separately from payment references. Verify session loss, restore throttles, grants to a new room, revoked codes and prevent accidental logging. Require an approved refund, partial refund, chargeback and access revocation process. Reconcile payouts separately from application events.
4. Confirm service-only grants, role tests, signed webhook failure logs without sensitive data, data retention, customer receipts and a support path. Update the four public policy pages together after qualified review. Preserve prior ownership across rollback. Document how to pause new checkout, reconcile in-flight payments and avoid duplicate refunds or grants.

Evidence today is limited to static review and synthetic release-denial checks. No gateway sandbox or live account was exercised. Revert the test and documentation changes independently. Do not toggle a provider to roll them back.
