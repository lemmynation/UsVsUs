> Historical planning only. The [security baseline](../security/README.md) supersedes operational and payment instructions here. Keep payments, advertising and premium sales off.

# B. Payment and entitlement security

Audit date: 2026-12-02. Premium is **off** in production (no PayMongo key set), so nothing here has been
exercised with real money yet.

## 1. Findings

| # | Area | Result | Severity |
| --- | --- | --- | --- |
| P1 | **Test payments on the live site** | ⚠ **Fixed in this branch.** A PayMongo *test* key (`sk_test_…`) was accepted in production. A test-mode "payment" (a fake card) would have unlocked a real pack and written a real `owned_packs` row into the production database. Now refused when `VERCEL_ENV=production`; premium switches off with a log line instead. Unit test added. Previews (staging) still accept test keys | High (fixed) |
| P2 | **Refunds don't revoke** | ⚠ Not built. `payments.status` only knows `pending / paid / duplicate`. A refunded buyer keeps the pack, and their restore code keeps working. Manual revocation SQL below. Automate only if refunds become regular | Medium, manual workaround |
| P3 | **No receipt** | ⚠ **Fixed in this branch.** Checkout had `send_email_receipt: false`, so buyers got no proof of purchase. Now `true`: PayMongo emails a receipt, and replies go to your Customer Support Email in PayMongo settings | Medium (fixed, needs a staging check) |
| P4 | Restore-code randomness | ✅ The code is the payment's UUID v4 from Postgres `gen_random_uuid()`: 122 random bits from a cryptographic source. Guessing one is not feasible | — |
| P5 | Enumeration | ✅ Restore is rate-limited to 10 tries per 10 minutes per network + phone (shared counter in Postgres). Wrong codes, pending payments and unknown codes all give the same `restore_not_found` | — |
| P6 | Leakage | ✅ The code is shown only on `/packs` to the phone that owns it. Not in room views, broadcasts, analytics or logs. It is also PayMongo's `reference_number`, so it shows in your PayMongo dashboard (intended: that is how you recover it) and possibly on PayMongo's receipt (to the buyer only) | — |
| P7 | Sharing | ✅ One purchase works on at most **3 phones**, enforced in SQL under a row lock (two phones racing can't both slip under). A shared code is capped at 3 | Accepted risk |
| P8 | Server-authoritative pricing | ✅ Price and currency come from `content/packs.json` on the server. The client sends only a pack slug. Grant requires PayMongo's paid amount and currency to equal the stored price | — |
| P9 | Webhook signature | ✅ HMAC-SHA256 over `timestamp.body`, constant-time compare. Even a valid webhook only *triggers* a re-check with PayMongo; its body is never trusted | — |
| P10 | Webhook idempotency | ✅ Events recorded by id; `grant_entitlement` is once per room per pack; a second paid payment for the same room is marked `duplicate` (for refund). Unit-tested | — |
| P11 | Live keys in development | ✅ `sk_live_…` is refused outside production. Fake checkout is refused against a real database | — |
| P12 | Return-URL spoofing | ✅ Checkout return links use `APP_URL`, never the request's Host header | — |
| P13 | Manual (event) grants | ✅ `grant-pack.mjs` goes through the same `grant_entitlement` with provider `manual`; `--dry-run` first | — |
| P14 | **Event packs don't expire** | ⚠ By design, not a bug: a manual grant is a normal purchase. The room keeps the pack, and the organiser's phone owns it permanently (with a restore code). There is no expiry column. Sell it as "yours to keep" (see report §6) rather than build expiry | Product decision |

## 2. Purchase recovery (customer lost the code)

No code needed: PayMongo already holds the buyer's email, and each payment's `reference_number` **is** the
restore code.

1. Customer emails support (address on `/terms`) with: the email they used at checkout, date, amount, and
   payment method. The PayMongo receipt is ideal.
2. You open PayMongo Dashboard → Payments → search the email. Check that the date, amount and method match.
   **All must match.** If they can't give the checkout email, ask for the receipt or the last 4 digits /
   GCash number's last 4 that PayMongo shows. Never send a code on a name alone.
3. Copy the payment's **reference number** (a UUID like `3f9c…`). Reply only to the checkout email address
   (not a different one they mention):
   > Here is your restore code: `<code>`. Open playusvsus.com/packs on your phone, tap Restore and
   > paste it. It works on up to 3 phones, so keep it private.
4. If they've already used 3 phones (`restore_limit`), free one slot after confirming identity:

   ```sql
   -- See which phones hold it (hashes only, no personal data):
   select session_token_hash, granted_at from owned_packs where payment_id = '<code>' order by granted_at;
   -- Remove the oldest one:
   delete from owned_packs where payment_id = '<code>'
     and session_token_hash = '<oldest hash from above>';
   ```

Target reply time: within 24 hours. Log each case (date, method, outcome) in the support sheet.

## 3. Refund with revocation (manual, until refunds are frequent)

1. Refund in PayMongo Dashboard → the payment → Refund (full).
2. Revoke in Supabase SQL editor (production), after checking `select * from payments where id = '<code>';`

   ```sql
   begin;
   delete from owned_packs  where payment_id = '<code>';
   delete from entitlements where payment_id = '<code>';
   commit;
   ```

   ⚠ The payment stays `paid` (there is no `refunded` status), so the refunded code could be restored
   again, and revenue metrics still count it. If that matters (it will once refunds happen at all), the fix is one migration: add
   `refunded` to the status check and stop `restore_owned_pack` from accepting it. About 1 hour, with a test.
   Recommendation: **build it before the first live sale** — it is small and closes the gap properly.
3. Duplicate payments (same room, same pack): refund in PayMongo; nothing to revoke (`duplicate` never
   unlocked anything).

## 4. Purchase confirmation (P3)

PayMongo's docs describe `send_email_receipt` but no way to customise the receipt's content
([Hosted Checkout](https://docs.paymongo.com/docs/payment-channels-hosted-checkout)). So:

- **PayMongo receipt** (now on): proof of payment, reply-to your support email.
- **Our confirmation** (already built): after checkout the room shows "Pack unlocked" with
  "Save your restore code in My packs", and `/packs` shows the code.
- **Recovery** (section 2): the receipt's email + reference let you find the purchase.

Check in the staging test (below) whether the receipt shows the reference number. If it does, tell buyers
"your receipt's reference number is your restore code". If not, the recovery process still works.

## 5. Isolated staging payment test (before any live key)

Needs your OK: it restores the paused "UsVsUs" Supabase project (free tier; 2 active projects allowed) and
adds Preview-only variables in Vercel. No production setting changes.

1. Supabase → project **UsVsUs** → Restore. Run all 15 migrations in order, then `supabase/seed.sql`,
   then `node --env-file=.env.staging scripts/seed-questions.mjs` and `scripts/check-db.mjs`.
2. PayMongo (test mode, available before verification) → API keys → copy `sk_test_…`. Webhooks → add
   `<preview URL>/api/payments/webhook` for `checkout_session.payment.paid`, copy its secret.
3. Vercel → Settings → Environment Variables, **Preview only** (a `staging` branch): staging Supabase URL and
   keys, `PAYMONGO_SECRET_KEY=sk_test_…`, `PAYMONGO_WEBHOOK_SECRET`, `APP_URL=<preview URL>`, `ADMIN_TOKEN`.
   Note Vercel previews may need *Deployment Protection* turned off for that branch so PayMongo's webhook
   can reach it (or use the protection-bypass header).
4. Test cases (each with a test card / test GCash from PayMongo's docs):

   | Case | Expect |
   | --- | --- |
   | Pay with test card | Pack unlocks for the whole room; `/packs` shows the code; receipt email arrives |
   | Pay with test GCash, close the tab before returning | Webhook unlocks it anyway |
   | Webhook disabled, return to the room | "Check payment" unlocks it |
   | Pay twice for the same room | Second payment marked `duplicate` |
   | Restore on phones 2, 3, 4 | 2 and 3 work, 4 says limit |
   | 11 wrong restore codes quickly | rate-limited |
   | Refund + revocation SQL | Pack gone from the phone and the room |
   | Set the test key with `VERCEL_ENV=production` | Premium hidden, log says test key refused |

5. Pause the staging project afterwards.

## 6. Going live (after business verification; each step needs your yes)

Follow `docs/launch.md` → "Later: turning premium on". Then one real ₱99 purchase with your own GCash,
check unlock + receipt + restore, refund it, run the revocation, and record the result.
