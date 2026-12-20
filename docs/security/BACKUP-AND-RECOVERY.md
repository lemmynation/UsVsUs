# Backup and recovery

**B01 remains open for production evidence.** A repository checkout recovers schema definitions and versioned questions. It cannot restore lost sessions, history, ownership or configuration. Verify actual provider recovery points and storage coverage before relying on them.

1. In the correct Supabase project inspect Database, Backups, scheduled snapshots and point-in-time recovery. Record date, retention, last successful point, scope and restore destination privately. Review [provider backup guidance](https://supabase.com/docs/guides/platform/backups).
2. For a fresh isolated database, provision expected roles and extensions. Review migrations in filename order and apply to the empty target. Compare objects and ledger before seeding reviewed non-personal content. Never replay the whole directory against production.
3. Use synthetic records to test create, join, role isolation, authorized recovery, access denial, scheduled retention and consistency. Capture a local snapshot, restore to a second disposable instance and check constraints, grants, functions, RLS, indexes and representative rows.
4. For real recovery require explicit approval, encrypted backups, restricted access, separate keys, expiry, a validated target and a rollback plan. Test an isolated restore before any switch. Address storage objects and provider settings separately. Never overwrite production during rehearsal.
5. Measure age of the newest verified recovery point (RPO evidence) and elapsed time to validated service (RTO evidence). Confirm acceptable loss and downtime with the owner. Store restore results privately and reassess monthly.

Phase 2 restored a synthetic PostgreSQL-compatible snapshot and verified schema and access. Production data RPO and RTO remain unverified. A proven restore is mandatory before sales.
