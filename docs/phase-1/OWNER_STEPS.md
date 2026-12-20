> Historical planning only. The [security baseline](../security/README.md) supersedes operational and payment instructions here. Keep payments, advertising and premium sales off.

# Phase 1: steps that need you

Nothing here has been run. Each step changes production or needs your Vercel or Supabase login.

## 1. Rollback rehearsal (about 15 min, Vercel dashboard)

Do it at a quiet hour. No migration is involved, so the database needs nothing.

1. Vercel → project `us-vs-us` → **Deployments**. Write down the current production deployment
   (commit and time) and the one before it.
2. On the previous one: **⋯ → Instant Rollback**. Note the time.
3. Run `node scripts/smoke.mjs https://us-vs-us-chi.vercel.app`. It should pass, and the footer should
   **not** have "For teams" if this branch has been deployed since.
4. On the current deployment: **⋯ → Promote**. Note the time. Vercel stops auto-promoting after a
   rollback until you do this.
5. Run the smoke script again.
6. Add the result to `docs/launch.md` under Rollback: date, time to roll back, time to re-promote, any surprise.

The rehearsal passes when both smoke runs pass and new pushes to `main` auto-deploy again.

## 2. Repair the migration record (Supabase SQL editor, production)

> **Superseded:** use the updated SQL in `docs/launch-readiness/01-production-safety.md` §4. The version
> below predates migrations 14–15 and expects 13 rows.

Production's `supabase_migrations.schema_migrations` doesn't match `supabase/migrations/`:

- Migrations 1–9 were run by hand, so they aren't recorded.
- 10–13 are recorded under the versions the Supabase connector generated (`20261013000547`,
  `20261013000551`, `20261013131041`, `20261014094640`), not the file names.

The schema itself is complete (`scripts/check-db.mjs` passes). The risk is a future `supabase db push`
trying to re-run every file. This only changes that bookkeeping table, never app data.

```sql
begin;
-- Record every repo migration as applied, under its file's version.
insert into supabase_migrations.schema_migrations (version, name) values
  ('20261007000000', 'rooms'),
  ('20261008000000', 'game_flow'),
  ('20261009000000', 'game_engine'),
  ('20261010000000', 'wrapped'),
  ('20261011000000', 'premium'),
  ('20261012000000', 'retention'),
  ('20261013000000', 'beta'),
  ('20261014000000', 'rematch'),
  ('20261015000000', 'owned_packs'),
  ('20261016000000', 'chain_reactions'),
  ('20261017000000', 'quiz_start_guard'),
  ('20261018000000', 'party_screen'),
  ('20261019000000', 'chaos_wrapped')
on conflict (version) do nothing;
-- Drop the four connector-generated duplicates (same migrations, other version numbers).
delete from supabase_migrations.schema_migrations
where version in ('20261013000547', '20261013000551', '20261013131041', '20261014094640');
select version, name from supabase_migrations.schema_migrations order by version;  -- expect exactly 13 rows
commit;
```

Then run `node --env-file=.env.vercel-production scripts/check-db.mjs`. It should still say
"Database is ready".

Going forward: apply new migrations with the Supabase CLI or the connector **using the file's own
version**, so the record keeps matching the repo.

## 3. Native Filipino review

`lib/i18n/fil.ts` and `content/i18n/fil.json` were written without a native speaker. Ask one reviewer to
play one Mind Match game and one Mutation Machine game in Filipino and mark anything stiff or wrong
(a screenshot plus the better wording is enough). The new "For teams" strings are at the end of `fil.ts`.

## 4. Start the beta campaign

As planned in `docs/sprint-2/CAMPAIGN.md`. Add one tagged link for the team page, for example
`https://us-vs-us-chi.vercel.app/teams?utm_source=linkedin`. `teams_view` carries the source;
`teams_inquiry` is a plain count.

Read the B2B numbers in the Supabase SQL editor:

```sql
select coalesce(properties->>'source', '(all email taps)') as source, event_name, count(*)
from events where event_name in ('teams_view', 'teams_inquiry')
group by 1, 2 order by 2, 3 desc;
```

`teams_inquiry` counts taps on "Email us", not emails sent. Count real inquiries in the inbox.
