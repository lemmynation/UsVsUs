# G. Analytics verification

## 1. Does `/admin/metrics` separate real users from test traffic?

| Need | Dashboard today | Verdict |
| --- | --- | --- |
| Genuine vs test sessions | ❌ Mixes everything. Smoke tests, E2E-against-live and your own games all count | Use the SQL below |
| Internal traffic | ❌ No flag. But a visit tagged `?utm_source=internal` is kept on that phone for 30 days (first touch), so your rooms can be excluded by source | Tag your own phones once (below) |
| Duplicate intent events | ✅ Price interest is counted **per host**, not per tap or room. `teams_inquiry` is a raw tap count (not deduped) | SQL dedupes per phone |
| Unique visitors | ⚠ `landing_view` has no visitor id for first-time visitors (no session cookie yet), so landing views are **page views**, not people | Use "qualified visitors" (below) |
| Per-source funnel | ✅ Growth section: visits → rooms → finished games by source | — |

Production today: 36 rooms created since launch; **none carry a source** (all from before attribution or
from scripts without cookies). So every number before this campaign is internal and the December count
starts from zero.

**Decision:** no dashboard change now. The SQL scorecard below gives exact independent-only numbers; a
"exclude internal" toggle on the dashboard is a ~2-hour follow-up if you'd rather click than paste SQL.

### Tag your own phones as internal (do this once per phone/browser, before the campaign)

1. Clear site data for the game's site on that phone (or use the phone's normal browser if you've never
   opened a tagged link).
2. Open `https://us-vs-us-chi.vercel.app/?utm_source=internal`.
3. From then on, rooms you create or join from that browser carry `source=internal` for 30 days. Repeat
   after 30 days. Smoke tests carry no source and are excluded too.

Excluded sources: `internal`, `friends`, `moderated`, `smoke-test`, and rooms with **no source**.

## 2. Definitions

| Metric | Exactly |
| --- | --- |
| Qualified visitor | a phone (anonymous id) that created or joined a room, from a non-excluded source |
| Created rooms | `room_created`, non-excluded source |
| Joined players | `player_joined` in those rooms (any source: invited guests count) |
| Started games | those rooms with `game_started` or `chaos_match_started` |
| Completed games | those rooms with `game_completed` or `chaos_match_completed` (one per room per game; rematches count again) |
| Repeat hosts | phones that created qualifying rooms on **2+ different days** |
| Purchase intent | distinct phones with `premium_interest`, `premium_price_interest` or `checkout_started` |
| Successful payments | `payments.status = 'paid'` with provider `paymongo` (real) or `manual` (events); never `fake` |
| Corporate inquiries | count **emails in the inbox** (the `teams_inquiry` event is a tap, not a sent email) |
| CAC | (ad spend + thank-you payouts) ÷ new paying customers, by campaign. Ad spend comes from Meta's dashboard; enter it by hand |

## 3. Scorecard SQL (read-only; Supabase SQL editor; change the date)

```sql
with params as (select timestamptz '2026-12-04 00:00+08' as since),
excluded as (select unnest(array['internal','friends','moderated','smoke-test']) as src),
rooms as (
  select e.room_id, e.anonymous_session_id as host, e.created_at,
         e.properties->>'source' as source, e.properties->>'campaign' as campaign
  from events e, params
  where e.event_name = 'room_created' and e.created_at >= params.since
    and e.properties->>'source' is not null
    and e.properties->>'source' not in (select src from excluded)
),
per_room as (
  select r.room_id, r.source, r.campaign,
         bool_or(e.event_name in ('game_started','chaos_match_started')) as started,
         count(*) filter (where e.event_name in ('game_completed','chaos_match_completed')) as completed,
         count(*) filter (where e.event_name = 'player_joined') as joins
  from rooms r left join events e on e.room_id = r.room_id
  group by 1, 2, 3
)
select source, coalesce(campaign, '-') as campaign,
       count(*)                          as rooms,
       sum(joins)                        as joined_players,
       count(*) filter (where started)   as started_games,
       sum(completed)                    as completed_games
from per_room group by rollup (source, campaign) order by source nulls last, campaign;
```

```sql
-- Qualified visitors, repeat hosts, purchase intent, payments (same window)
with params as (select timestamptz '2026-12-04 00:00+08' as since),
q as (
  select anonymous_session_id as phone, event_name, created_at, properties->>'source' as source
  from events, params
  where created_at >= params.since and anonymous_session_id is not null
)
select
  (select count(distinct phone) from q where event_name in ('room_created','player_joined')
     and source is not null and source not in ('internal','friends','moderated','smoke-test'))  as qualified_visitors,
  (select count(*) from (select phone from q where event_name = 'room_created'
     and source is not null and source not in ('internal','friends','moderated','smoke-test')
     group by phone having count(distinct (created_at at time zone 'Asia/Manila')::date) >= 2) h) as repeat_hosts,
  (select count(distinct phone) from q
     where event_name in ('premium_interest','premium_price_interest','checkout_started'))          as purchase_intent_phones,
  (select count(distinct phone) from q where event_name = 'teams_inquiry')                         as teams_email_taps,
  (select count(*) from payments, params where status = 'paid' and provider in ('paymongo','manual')
     and paid_at >= params.since)                                                                   as successful_payments,
  (select coalesce(sum(amount_minor), 0) / 100.0 from payments, params where status = 'paid'
     and provider in ('paymongo','manual') and paid_at >= params.since)                             as revenue_php;
```

⚠ Rooms are deleted a few days after they expire and their events lose `room_id`, so **run the first query
daily** and paste the result into the tracking sheet (as `docs/sprint-2/VALIDATION.md` already says).

Purchase-intent events from your own phone aren't source-tagged on the event itself; with only a handful of
real hosts, sanity-check by eye.

## 4. Do we need consent controls?

**Today: no banner needed** ❓ (not legal advice), because:
- only first-party cookies: `uvu_session` (strictly necessary: keeps your seat and packs), `uvu_src`
  (where the visit came from, 30 days, no personal data), `uvu_display` (TV only);
- no third-party scripts, pixels or ad cookies; events carry no names, answers or raw IP;
- the privacy notice already lists each cookie and its purpose.

Under the Data Privacy Act this is processing for a legitimate interest with notice, of data that isn't
linked to a named person.

**A consent banner becomes required before** adding a Meta Pixel, Google Analytics, TikTok Pixel or any
other third-party tracker. The ad experiment above is designed to run without one.
