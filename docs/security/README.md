# USVSUS security knowledge base

**Baseline v1.1 | 21 December 2026 PHT | Free game**

This is the authoritative public engineering reference. It supersedes earlier launch notes, product plans and historical audit summaries. Read [AGENTS.md](../../AGENTS.md) first. Use [private reporting](../../SECURITY.md) for incidents. Keep operational evidence, provider exports, personal data, secrets and reproduction records outside Git, deployment inputs and static assets.

| Task | Read in order |
| --- | --- |
| Start a change | [Verified controls](SECURITY-BASELINE.md), [single finding register](VULNERABILITY-REGISTER.md), [architecture](SECURITY-ARCHITECTURE.md), [decisions](SECURITY-DECISIONS.md), [tests](SECURITY-TEST-REGISTRY.md) |
| Trace a release | [Audit evidence](AUDIT-INDEX.md), [remediations](REMEDIATION-HISTORY.md), [changelog](SECURITY-CHANGELOG.md) |
| Ship or maintain | [Infrastructure](INFRASTRUCTURE-BASELINE.md), [release gates](SECURITY-RELEASE-CHECKLIST.md), [schedule](SECURITY-MAINTENANCE.md), [limits](KNOWN-RISKS-AND-LIMITATIONS.md) |
| Handle an outage | [Response and rollback](INCIDENT-RESPONSE.md), [recovery](BACKUP-AND-RECOVERY.md) |
| Consider monetization | [Mandatory payment handover](PAYMONGO-SECURITY-REQUIREMENTS.md) before design. Keep sales off. |

The owner maintains access, recovery, risk decisions and deployment receipts. Contributors own affected tests and records. CI verifies the submitted code. Provider state needs a dated read-back. Follow the release checklist even for changes limited to tests and documentation.
