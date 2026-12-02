# A. Production safety

Audit date: 2026-12-02. Read-only: nothing in production was changed. Labels: **✅ Verified today**,
**⚠ Finding**, **❓ Not verifiable from here**.

## 1. The three merged PRs

| PR | Merge commit | What it shipped | Live in production? |
| --- | --- | --- | --- |
| [lemmynation/UsVsUs#36](https://github.com/lemmynation/UsVsUs/pull/36) | `24a24a4` | Phase 0 audit, Phase 1 `/teams` inquiry page | ✅ `/teams` returns 200, footer shows "For teams", listed in the sitemap |
| [lemmynation/UsVsUs#37](https://github.com/lemmynation/UsVsUs/pull/37) | `30e57f1` | Phase 2: restore packs without an account, Filipino premium screens, migration 14 | ✅ `/packs` 200; `POST /api/packs/restore` answers `restore_not_found`; migration `20261020000000 restore_packs` recorded in production |
| [lemmynation/UsVsUs#38](https://github.com/lemmynation/UsVsUs/pull/38) | `27e21bf` | Phases 3–6: occasion pages, sitemap, `grant-pack.mjs`, migration 15 | ✅ `/play/couples`, `/play/barkada`, `/play/family`, `/play/christmas-party` all 200 and in `/sitemap.xml`; migration `20261021000000 manual_grants` recorded |

❓ **Deployment revision IDs.** The Vercel connector here returns *403 forbidden* for the `lemmynation`
team, so I could not read deployment IDs or which commit each one built. Everything above is verified from
the live site's behaviour, which only `27e21bf` (or later) produces. To confirm the exact revision:
Vercel → `us-vs-us` → Deployments → the one marked **Production** → its commit should read `27e21bf`.
(Or approve team access for the Vercel connector and I'll read it.)

## 2. Read-only production audit

| Check | Result |
| --- | --- |
| Site | ✅ 200 in 0.14–0.79 s from `sin1` (Singapore) for all 12 public pages |
| Security headers | ✅ HSTS (2 years, preload), `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, strict referrer |
| Database | ✅ "UsVsUs Production", Postgres 17, `ACTIVE_HEALTHY`, Singapore |
| Supabase plan | ⚠ **Free**. No daily backups, pauses after a week idle (the daily cleanup keeps it awake). Needs Pro before taking money (see report §10) |
| Security advisor | ✅ Only the intended "RLS enabled, no policy" note, on all 21 tables (deny-all to the browser key) |
| Data | 17 rooms live, 0 payments, 0 entitlements, 0 owned packs. 36 rooms created since launch, 21 games started, 5 + 3 finished. Almost all internal |
| Admin endpoints | ✅ `/api/admin/cleanup` → 401 without the token (GET and POST). `/admin/metrics` shows only the login form. Login is rate-limited (shared Postgres counter) and the cookie is httpOnly, `SameSite=Strict` |
| Payment endpoints | ✅ Webhook → 401 `invalid_signature` on an unsigned body. Fake checkout → 404 (refused in production). `/api/packs/mine` → empty list for a new phone |
| Secrets | ✅ Code reads only `SUPABASE_SECRET_KEY` (server), `ADMIN_TOKEN`, `CRON_SECRET`; the browser gets only the publishable key, which can't read tables (RLS). ❓ I can't list Vercel's variables (403). Check in Vercel → Settings → Environment Variables: all five are **Production only** and **Sensitive**, and no `PAYMENT_PROVIDER`, `ROOM_STORE` or `RATE_LIMITS` is set |
| Dependencies | ✅ `npm run check`: lint, typecheck and **445 unit tests pass** (35 files) |

## 3. Rollback rehearsal (exact steps, about 15 minutes, your Vercel login)

Do it at a quiet hour (weekday 10:00–11:00 Manila). No database step is involved: migrations 14 and 15 are
additive, so the previous build runs fine against today's schema.

1. Vercel → project **us-vs-us** → **Deployments**. Filter *Production*. Write down:
   - current: deployment URL, commit (`27e21bf`), time
   - previous: the one built from `30e57f1` (PR #37)
2. Previous deployment → **⋯ → Instant Rollback** → confirm. Start a stopwatch.
3. When the banner says it's live, stop the watch. Then in PowerShell:
   ```powershell
   node scripts/smoke.mjs https://us-vs-us-chi.vercel.app
   ```
   Expected: passes. `/play/couples` now returns **404** (it arrived in PR #38): that proves the rollback took.
4. Current deployment (`27e21bf`) → **⋯ → Promote** (Vercel stops auto-promoting after a rollback until you
   do this). Time it.
5. Run the smoke script again. Expected: passes, `/play/couples` is 200 again.
6. Push or merge anything small to `main` later the same day and check that it auto-deploys.
7. Write in `docs/launch.md` under a new "Rollback" heading: date, rollback time, promote time, surprises.

**Pass:** both smoke runs pass, `/play/couples` flips 404 → 200, the next push auto-deploys.
**If the promote fails:** redeploy `27e21bf` from the Deployments list (⋯ → Redeploy). The database is
untouched either way.

Smoke runs leave one or two rooms called "Smoke" that expire on their own.

## 4. Migration-record repair (needs your separate yes; not run)

### What's wrong

Production's `supabase_migrations.schema_migrations` has 6 rows; the repo has 15 migration files.

| Repo files | Production record |
| --- | --- |
| 1–9 (`20261007…` – `20261015…`) | **missing** (applied by hand in the SQL editor) |
| 10–13 | recorded under connector-made versions `20261013000547`, `20261013000551`, `20261013131041`, `20261014094640` |
| 14–15 | ✅ recorded under the file's own version |

The schema itself is complete. The only risk is tooling: `supabase db push` or `supabase migration list`
would treat files 1–13 as never run and try to run them again.

### Updated SQL (replaces the version in `docs/phase-1/OWNER_STEPS.md`, which predates 14–15)

This version **renames** the four rows instead of deleting them, so the SQL text Supabase saved with them
(`statements`) is kept.

```sql
-- Step 0 (read-only): copy this output somewhere safe before changing anything.
select version, name, created_by from supabase_migrations.schema_migrations order by version;

begin;
-- 10–13: give the connector-made rows their file's version (keeps their saved statements).
update supabase_migrations.schema_migrations set version = '20261016000000' where version = '20261013000547';
update supabase_migrations.schema_migrations set version = '20261017000000' where version = '20261013000551';
update supabase_migrations.schema_migrations set version = '20261018000000' where version = '20261013131041';
update supabase_migrations.schema_migrations set version = '20261019000000' where version = '20261014094640';
-- 1–9: record them as applied (they were run by hand).
insert into supabase_migrations.schema_migrations (version, name) values
  ('20261007000000', 'rooms'), ('20261008000000', 'game_flow'), ('20261009000000', 'game_engine'),
  ('20261010000000', 'wrapped'), ('20261011000000', 'premium'), ('20261012000000', 'retention'),
  ('20261013000000', 'beta'), ('20261014000000', 'rematch'), ('20261015000000', 'owned_packs')
on conflict (version) do nothing;
select count(*) from supabase_migrations.schema_migrations;  -- must be 15; if not, run: rollback;
commit;
```

Then: `node --env-file=.env.vercel-production scripts/check-db.mjs` → "Database is ready".

### Risks, honestly

| Risk | Likelihood | Effect | Mitigation |
| --- | --- | --- | --- |
| Typo in a version | Low | A file looks un-run again | The count check before `commit`; Step 0 copy lets you restore |
| Touching app data | None | — | Only `supabase_migrations.schema_migrations` is written. No app table, function or row changes |
| Breaking the live site | None | — | The app never reads this table |
| A future `db push` re-running a file anyway | Low | Errors or duplicate objects | Files are written "safe to re-run" (`if not exists`, `create or replace`); still, run `supabase migration list` and expect all 15 "applied" before any push |
| Losing the connector's history | None with this version | — | Rows are renamed, not deleted |

**Rollback:** reverse the four `update`s (swap the versions back) and
`delete from supabase_migrations.schema_migrations where version between '20261007000000' and '20261015000000';`

**Is it urgent?** No. It only matters before the first `supabase db push`. Nothing in the launch needs it.
It is worth doing before a staging project is set up from the same migrations.
