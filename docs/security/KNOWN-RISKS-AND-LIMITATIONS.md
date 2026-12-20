# Remaining risk and limits

The [register](VULNERABILITY-REGISTER.md) is the sole source of finding status. These are operating decisions for the owner. Technical review provides no legal certification.

| Decision | Current boundary | Evidence needed to lift it |
| --- | --- | --- |
| Continue free play | Conditional on monitoring, hosting clearance and tolerance for loss of transient sessions. | M3 provider confirmation, monitored health and a recorded recovery decision. |
| Expand traffic | Hold promotion while H01 remains unresolved. Treat broadcast metadata as untrusted. | Written hosting clearance or approved compliant plan, M2 channel review, quota headroom and privacy review. |
| Change database | Preserve RLS and server-only authorization. | S01-S03 grant, transport and history review, isolated migration and rollback evidence, separate owner approval. |
| Rely on recovery | B01 local restore verified 2026-12-21 PHT. Nominal loss up to 24 h, longer after downtime. PC loss could still lose all history. | Verify independent encrypted media and full-service recovery before relying on durable grants. |
| Interpret analytics | Provider aggregates include possible test traffic and repeat devices. | Consent and QA separation, event-level reconciliation on permitted data and professional privacy review. |
| Sell packs | NO-GO. I01 remains unresolved for commercial use. | All [payment gates](PAYMONGO-SECURITY-REQUIREMENTS.md) including business verification and independent audit. |

Inline script initialization, local counter fallback, shared operator identity, finite provider log retention and solo review remain constraints. Review with each relevant architecture change and monthly. Never interpret a green check as proof beyond its named scope.
