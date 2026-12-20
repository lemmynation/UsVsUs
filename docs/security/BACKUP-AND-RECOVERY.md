# Backup and recovery

## B01 | Local application restore verified, disaster recovery partial

On **2026-12-21 Philippine time** (2026-12-20 UTC), two on-demand Windows Task Scheduler runs captured actual production snapshots and independently restored them in isolated, in-memory PostgreSQL via PGlite. The second restore plus checks took **1.805 seconds** and a separate disk recheck took **1.612 seconds**. This measures database validation only. Provisioning, secrets, managed services, traffic cutover and full-service RTO remain untested. Daily scheduling targets up to 24 hours of data loss under normal operation. Downtime or failures extend that window. Loss of the PC could mean total loss without a verified portable copy.

See [PR 59](https://github.com/lemmynation/UsVsUs/pull/59) and [scripts](../../scripts/recovery). Use only the restricted private installation. Never save data, keys, configuration, logs or provider exports in Git or a deployment directory.

## Scope and safeguards

- A dedicated session obtains short-lived connection parameters from the authorized Supabase CLI. The engine validates project and pooler, verifies TLS and exports one repeatable-read, read-only transaction snapshot. A matching PostgreSQL client dumps public and migration schemas using that same snapshot. No production restore command exists in the runner.
- The encrypted package contains logical schema and data, indexes, constraints, sequence state, RLS, functions, grants, non-system role properties and membership inventory. Managed role passwords, temporary CLI identities, provider internals and external assets are excluded. Recreate managed identities through the provider. Rehearsal builds restricted role stand-ins with no login and the required service bypass. Never replay provider administrator memberships blindly.
- The runner checks for Auth users, Storage objects or buckets, Vault secrets, large objects and unexpected table schemas. Changes can stop capture. Design separate procedures for new workloads before rollout. Inventory Auth configuration, identity providers, signing keys, database credentials, encryption material, scheduled functions, storage objects, Realtime settings and deployment variables separately in approved secure storage. Recheck [provider coverage](https://supabase.com/docs/guides/platform/backups).
- SQL stays in memory during normal execution. Compressed data is protected with AES-256-GCM, a random nonce and a Windows current-user DPAPI-protected key. The manifest has a SHA-256 digest. Authentication and restoration both precede promotion. Protect the host, paging files and account. An unlocked owner session can decrypt data.
- The engine compares all captured table counts and row fingerprints, routine definitions, permissions, policy metadata and indexes. It verifies RLS, denied guest reads and restricted function execution. Existing underlying grant limitations remain tracked under S01. The SQL dump comes from a trusted source. Never run an untrusted backup or expose its contents to logs.

## Operations

From the private installation in PowerShell 7.4 or later, run the commands below. Keep the dedicated Windows account signed in. The current task uses interactive login, missed-start handling and retries. Verify the installed runtime, Supabase login, CA and locked dependencies after upgrades.

```powershell
.\Backup.ps1 -Mode Backup
.\Backup.ps1 -Mode Status
.\Backup.ps1 -Mode Verify
Get-ScheduledTaskInfo -TaskName 'USVSUS Daily Recovery'
```

Verify restores the newest completed snapshot in memory and discards the instance after checks. Use -Folder with an absolute snapshot directory for a specific recovery point. Confirm zero task result, fresh successful entry and digest. Investigate failure, missing task or age over 26 hours immediately. Reauthenticate locally through Supabase CLI if needed and run Backup again. Never put a password or key on a command line. Preserve the last good copy and quarantine incomplete folders.

Retention selects the newest set per UTC day for seven days with backups, plus the newest set for each of four prior ISO weeks with backups. Overlap is allowed. Additional runs have a seven-day grace period. Only validated, correctly named sets containing exactly the two expected files are pruned after a new success. Pending, linked and unfamiliar entries require manual review. Run Test-Recovery.ps1 on changes. Revisit memory and the 128 MiB dump buffer before growth.

## Off-device recovery and incidents

Use Export with -Folder pointing at an approved offline removable drive. Supply a unique long passphrase in the secure local prompt. It protects a separate portable key with PBKDF2-SHA256 and AES-GCM. Run VerifyExport against the new timestamped subfolder, re-enter the passphrase, then safely eject and store separately. Never copy key.dpapi as a portable recovery key. Retain more than one known good generation. Prove recovery on a second trusted machine before accepting disaster recovery. Keep the passphrase separately from the drive.

For loss of the PC, rebuild the restricted installation from reviewed scripts and locked dependencies. Recreate the project reference from provider settings. VerifyExport does not require the old Windows profile. For permanent recovery, obtain explicit approval, isolate a fresh matching PostgreSQL environment, review role mappings and extension support, and use the authenticated archive reader to supply SQL in memory to a separately reviewed restore process. The shipped verifier never performs cutover. Reconcile history, ownership, RLS, permissions, constraints, counts and service behavior before seeking approval to switch. Preserve the old target for rollback. A Git checkout alone cannot recover historical data.
