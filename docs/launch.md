# Beta operations

[Production](https://playusvsus.com/) follows protected main on Vercel. Read the [security index](security/README.md) and follow the [release checklist](security/SECURITY-RELEASE-CHECKLIST.md) for every release. The [infrastructure baseline](security/INFRASTRUCTURE-BASELINE.md) governs provider configuration. Treat earlier launch, marketing, analytics and payment plans as historical design material.

## Development and deployment

1. Use Node 24 and the lockfile. Run `npm ci --ignore-scripts`. Local development defaults to memory. Keep production credentials out of local builds, tests, CI and previews.
2. For database work use a disposable isolated project. Follow [schema recovery](security/BACKUP-AND-RECOVERY.md) and the README setup steps. Check both stores. Run `scripts/check-db.mjs` and question seeding only against an explicitly selected disposable target. Reconcile the live migration ledger before requesting separate approval for any production change, including seed writes.
3. Exercise feature changes in isolation. Party Screen depends on Chain Reactions. Test pairing, approvals, restricted displays and disconnected TVs with both flags enabled, then repeat with the feature disabled. Never replay a migration as a feature toggle.
4. Review the PR, protected preview and required checks. Record the previous deployment and follow the release checklist through alias verification. The smoke script and live Playwright suite create real rooms and events. Use isolated targets. Routine production checks are read-only.
5. Review activation, completions, shares, replay, errors, latency and feedback before adding game types. Check scheduled retention runs without invoking cleanup. Follow the [maintenance schedule](security/SECURITY-MAINTENANCE.md) and [rollback guide](security/INCIDENT-RESPONSE.md).

Keep PayMongo, advertising and sales off. See the [commercial prerequisites](security/PAYMONGO-SECURITY-REQUIREMENTS.md).
