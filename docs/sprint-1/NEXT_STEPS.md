# Next steps after Sprint 1

## Waiting on your approval

1. **Push** `sprint-1-revival` and open a PR (committed locally).
2. **Deploy** after merge. No migration is needed: the new events and properties fit the existing
   `events` table. Production keeps `PAYMONGO_*` unset, so the pack shows as "Coming soon".
3. **Delete merged branches** (15 local and remote branches are fully merged into `origin/main`).
4. **Drop the stash** (`git stash@{0}`) once the branch is committed; the edits are also in
   `docs/sprint-1/preserved-uncommitted.patch`.

## Production smoke test (prepared — not run)

Run only after you approve the deploy. Each run creates 1–2 rooms named "Smoke" (they expire).

```powershell
node scripts/smoke.mjs https://us-vs-us-chi.vercel.app
```

Then by hand, on two real phones (one iPhone, one Android), using a tagged link so test traffic is
easy to spot and ignore:

1. Open `https://us-vs-us-chi.vercel.app/?utm_source=smoke-test`. Tap **Start a game** → lands on Who's playing.
2. Couple → create → **Share invite** → open it on the second phone (check the link ends with `?utm_source=invite`).
3. Second phone: nickname prefilled the second time round; join.
4. Start → round intro counts down and starts by itself. Sound starts off; turn it on and off on one phone.
5. Play to Wrapped: Rematch visible without scrolling; headline "X knows Y better 👑"; **Dare your
   friends** opens the share sheet; **Share results** shares the image.
6. Rematch → lobby shows "Coming soon · I'd play this"; tap it once.
7. `/admin/metrics` → Growth and retention: a `smoke-test` row with 1 visit and 1 room; an `invite` row with 1 join.
8. Check Vercel runtime errors for the last hour (none expected).

## Unresolved risks

| Risk | Impact | Mitigation |
| ---- | ------ | ---------- |
| 6 s round auto-start may feel rushed for first-timers | Confusion on round 1 | Watch it in playtests; the constant is `AUTO_START_MS` in `components/game/round-intro.tsx`. |
| Sound is off by default | Few players may discover it | "Sound" button in the game header, choice sticks. Ask about it in playtests. |
| First-touch attribution needs the `uvu_src` cookie | Blocked cookies / in-app browsers lose the link between visit and room | Visits are still counted; such rooms show as `unknown`. |
| Retention needs time | D7 / D30 stay "no data yet" for 1–5 weeks | Expected; judge D1 and returning first. |
| Supabase realtime + multiple instances weren't exercised | Realtime bugs only show in production | Production smoke test above, plus `playwright.live.config.ts` when approved. |
| Purchase recovery (from the audit) is still open | Matters only when payments go on | Before payments: receipts + restore by reference. |
| `next` dev prints an upgrade notice aimed at AI agents | None now (fixed by the patch) | — |

## Estimated remaining effort (solo, AI-assisted)

| Item | Hours |
| ---- | ----- |
| Review, commit, PR, deploy, production smoke test | 2–3 |
| Run the 3-week playtest (your time: recruiting, 4–6 sessions, 5 interviews) | 12–15 |
| Fixes from playtest findings (estimate) | 8–16 |
| Content: double the free questions per mode, Filipino-specific sets | 10 |
| Before payments: receipt + restore, bundle SKU, Vercel Pro, PayMongo live, refund page | 18–22 |

## Recommendation

Ready for an **independent public beta playtest** once the branch is merged, deployed and passes
the smoke test above. It is **not** commercially validated: there is no independent player data
yet. Keep payments off until the playtest meets the bars in `PLAYTEST_PLAN.md`.
