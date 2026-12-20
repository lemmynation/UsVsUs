# Infrastructure baseline

Observed 2026-12-20. Verify again for access, billing, provider, workflow or deployment changes. Keep operational details and provider exports in the private evidence store.

## Source and automation

Main requires a pull request, current base, resolved review threads and six successful checks. Force pushes and deletion are restricted. No configured bypass actors. Independent approval count is zero while there is one maintainer. An administrator can still reconfigure the rules. Use GitHub private vulnerability reporting.

| Check | Expected source | Evidence to inspect |
| --- | --- | --- |
| check | GitHub Actions | Install without lifecycle scripts, audit, lint, type check, unit tests, build and release-mode denial tests |
| e2e | GitHub Actions | Built-page browser coverage and separate analytics run |
| secrets | GitHub Actions | Gitleaks result |
| codeql | GitHub Actions | Analysis workflow |
| CodeQL | GitHub Advanced Security | Reported scan result |
| Vercel | Vercel | Deployment status for the PR revision |

Keep full action commit pins, read-only default workflow permissions, narrow analysis permissions, unprivileged fork checks and weekly Dependabot configuration. Review workflow and lockfile changes manually. Verify required app identities before renaming a job.

## Hosting and storage

- Vercel builds Next.js on Node 24 from main. Compare the project production target with the domain alias and SHA. Keep production credentials separate from protected previews and preview access scoped. Require an identified previous deployment for rollback.
- Use vercel.json for the function region and daily authenticated retention schedule. Review execution logs without triggering cleanup. Track failed requests and usage. Review [plan terms](https://vercel.com/legal/terms) with the owner before marketing.
- Keep Supabase application tables behind RLS with no direct guest policies and restrict privileged operations to the server. Verify default and effective privileges, SQL transport, API schema exposure, publication membership, channel permissions, storage policies, migration history and backup status separately. See [open items](KNOWN-RISKS-AND-LIMITATIONS.md).
- Never include production variables in tests, examples, build reports or PR comments. Inspect key names and scopes without retrieving values. Treat GitHub permissions and independent provider roles as separate access paths.

## Backup host | 2026-12-21 PHT

Windows Task Scheduler runs the restricted [backup runner](BACKUP-AND-RECOVERY.md) daily under the interactive owner identity. Two task launches passed. Scope includes the application and migration ledger. Provider tier and an independent recovery point remain unverified. Review account availability, scheduler result, CLI session, CA expiry, free space and key portability. No new cloud service or production write is required.
