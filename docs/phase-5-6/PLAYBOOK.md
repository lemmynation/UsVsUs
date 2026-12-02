# Phases 5–6: international and scale playbooks

These phases depend on demand that doesn't exist yet, so they're written as ready-to-run playbooks with
triggers, not as code. Each section lists what to do when its trigger fires.

## Phase 5: more languages and regions

**Trigger:** at least 10% of visits for 2 weeks come from browsers set to one other language. Read it in
the Supabase SQL editor once `landing_view` carries the browser language (one-line follow-up: add
`navigator.language` to `TrackOnMount`). Or a paying customer needs it.

### Adding a language (about 1 day of dev work plus a reviewer)

1. `lib/i18n/index.ts`: add `{ code, label }` to `LANGUAGES`, with the label in that language
   (for example "Español", "日本語"), never a flag.
2. Copy `lib/i18n/fil.ts` to `<code>.ts` and translate it. `content/i18n/fil.json` likewise for questions
   and Mutation Machine cards. The unit test fails until every key and placeholder is covered.
3. **Review:** a native speaker plays both games end to end. Translate jokes and slang for meaning, not
   word for word. Drop a question rather than ship a confusing one (questions stay shared by id, so a
   mixed-language room still plays the same question).
4. Fonts: Geist covers Latin, Cyrillic and Vietnamese. CJK, Thai, Hindi and Arabic need a Noto fallback
   added in `app/layout.tsx`.
5. Right-to-left (Arabic, Hebrew): set `dir="rtl"` from the language and change `pl-*`/`pr-*`/`left`/`right`
   utilities to logical ones (`ps-*`, `pe-*`, `start`, `end`). Budget 2–3 days and run the layout specs.
6. Legal pages stay English (on purpose) until a lawyer in that market reviews a translation.

Mixed-language rooms already work: language is per phone, scoring and question ids are shared.

### Regional pricing

PayMongo charges in PHP only, and foreign cards pay +1%. Don't add currencies until **≥ 20 paid orders
from outside the Philippines**. Then compare Stripe vs Paddle (merchant of record handles foreign VAT/GST)
and add a `prices` map per currency to `content/packs.json`, chosen on the server from the checkout
country. Never chosen from the UI language.

## Phase 6: scale and retention

| Build                                               | Trigger                                                                   | Rough size                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------- |
| Accounts (Supabase Auth, Google + email magic link) | ≥ 5 lost-pack support emails a month, or org customers need shared access | 1–2 weeks incl. account deletion and guest migration |
| Bundle (All Access)                                 | ≥ 3 paid packs on sale and repeat buyers seen                             | 2 days                                               |
| Cosmetics (room themes, frames)                     | D7 return ≥ 25% for a month, so people come back to see them              | 1–2 weeks                                            |
| More game modes                                     | completion ≥ 70% and rematch ≥ 40% on the current two                     | per mode 2–3 weeks                                   |
| Corporate subscriptions / white-label               | ≥ 3 repeat corporate customers                                            | 3+ weeks                                             |
| Admin pricing UI                                    | > 1 person changing prices                                                | 3 days                                               |

Never: loot boxes, virtual currency, battle passes, pay-to-win.

## Monthly review (keep doing this)

On the 1st of each month, fill in the decision table in `docs/phase-3/MARKETING.md`, check the triggers
above, and pick at most one build for the month.
