# Security decisions

Recorded 2026-12-20. These decisions apply to the free release. Preserve the reason and evidence if replacing a control.

| ID and risk | Decision, alternative and rationale | Cost to users and runtime | Maintenance and reconsideration |
| --- | --- | --- | --- |
| ADR-01 Cross-room disclosure | Use server projections, hashed guest sessions and RLS. Direct browser queries would require a different identity model. | No signup, additional server round trips and reliance on cookies. | Test every viewer, role and phase on store changes. Revisit with accounts or private channel claims. |
| ADR-02 Stale admin access | Sign a server deadline. Browser expiry alone cannot enforce lifetime. | Periodic login and a small verification cost. | Test expiry and rotation. Move to individual MFA-backed identities before expanding operator access. |
| ADR-03 Parsing and recovery abuse | Bound streams and share sensitive budgets. Declared sizes and session-only budgets are insufficient. | One counter lookup, some shared networks may see throttling. | Track rejections and database availability. Revisit envelopes when introducing larger media. |
| ADR-04 Freshness and privacy | Use hints with polling and no-store private views. Sending state in broadcasts or caching images would extend exposure. | More refetches and image renders. | Measure load and test reconnects and sender restrictions before scaling. |
| ADR-05 Browser compatibility | Scope script origins, restrict handler attributes and isolate optional measurement. A nonce-only policy needs a rendering trial with partial prerendering. | Inline bootstrap residual risk and an extra frame after consent. | Revisit on rendering, tag or framework changes. Test both policies and blocked scripts. |
| ADR-06 Solo releases | Require a current PR, resolved discussions and provider-bound checks. Mandatory second-person approval would deadlock a single maintainer. | CI latency and reliance on owner review. | Inspect rule drift monthly. Require independent review when staffing permits or payments enter scope. |
| ADR-07 Financial integrity | Disconnect runtime checkout and keep only an isolated fake fixture. A settings-only switch could permit accidental activation. | No revenue, no gateway network cost. | Keep denial tests. Require new implementation, audited recovery and commercial approval before activation. |
| ADR-08 Recovery | Exercise synthetic restores first. Unapproved production copies could expose player data. | Low cost, no verified production recovery time. | Review monthly. Obtain an approved encrypted recovery path before valuable durable data accumulates. |
