# Growth reporting for UsVsUs

Report in Asia/Manila, in PHP. Define a day from midnight to midnight and a week from Monday through Sunday. Label an unfinished period. The app's anonymous identifier, GA's browser identifier and Search Console's aggregations have different scope. Keep each system's counts in its own series.

| Metric | Source and counting rule | Limit |
| --- | --- | --- |
| Daily / weekly visitors | GA4 Total users within the selected day or week | Consent and blockers reduce coverage. Query weekly uniques directly. Summing daily uniques double-counts. |
| Sessions by marketing source | GA4 Sessions grouped by Session source / medium | GA sessions follow Google's sessionization. Compare first-touch with First user source / medium and the app's first_* fields. |
| Campaign performance | Session campaign, sessions and users. Separate event counts by session_campaign and creative. | Internal links preserve the first source in the active app session. Dark social can appear direct. |
| Unique hosts | Distinct non-null anonymous_session_id on first-party room_created during period | Identifies a browser membership cookie. GA total users filtered to game_created estimates the measured subset. |
| Games created | Count newly created rooms, distinct room IDs while retained. GA game_created counts consented success responses. | Creation precedes play. Rematches reuse a room. |
| Players joined | First-party player_joined, one successful new membership. GA game_joined for the consented subset. | Excludes hosts and reconnects. One person may enter multiple rooms or rejoin after leaving. |
| Games started | Count individual game_sessions and chaos_matches by started_at | One row per match, including each rematch. Admin's quiz funnel uses distinct rooms. |
| Games completed | Count normal FINISHED quiz matches and RECAP chain matches by ended_at | Exclude early wraps. GA game_completed can miss consent rejection, host handover attribution or a lost response. |
| Returning hosts | Distinct first-party anonymous creators in period with a prior room_created in retained history before the current creation | Includes a second creation on the same day. For day-based retention require an earlier Manila calendar day. GA returning users measures general repeat visits. |
| Game completion rate | Fraction of matches started in cohort that reach a normal completion, across both engines | Match numerator and denominator by match ID internally. Allow a full game lifetime to elapse. Period finishes / starts is a flow ratio and can exceed 100%. |
| Visitor-to-host conversion | GA total users with game_created divided by GA total users, same period, scope and filters | A browser-level measured conversion. The admin's visit-to-room estimate has a different denominator. |
| Sharing / invitations | GA event counts for share, invite_link_copied and invite_opened, plus share users. First-party room-level share→join in admin metrics | Copied links overlap shares. Opened invite and joined visitor can differ in consent or device. |
| Premium intent | GA total users with premium_interest and total users with premium_viewed. For a conversion funnel require view followed by interest. First-party price-interest is separate. | Indicates stated demand. Neither revenue nor a sale. |
| Organic impressions / clicks | Search Console Web Search site-impression table by date, page or query as appropriate | Search Console dates use Pacific Time. Label the series separately. Search clicks and GA sessions will differ. |

## Reconciliation before room cleanup

Use a read-only query in the owner's Supabase SQL Editor. Export only aggregate counts into the existing reporting sheet. The game tables roll off with room retention. Snapshot daily and revise recent days while matches mature. The query groups by start date so each completion has the same cohort denominator.

```sql
with matches as (
  select g.started_at, case
    when g.phase <> 'FINISHED' then 'open'
    when w.report->>'endedEarly' = 'true' then 'early'
    when w.report->>'endedEarly' = 'false' then 'complete'
    else 'unclassified' end as outcome
  from game_sessions g
  left join wrapped_reports w on w.game_session_id = g.id
  union all
  select started_at, case when phase = 'RECAP' then 'complete' else 'open' end
  from chaos_matches
)
select (started_at at time zone 'Asia/Manila')::date as start_day,
       count(*) as games_started,
       count(*) filter (where outcome = 'complete') as games_completed,
       count(*) filter (where outcome = 'early') as early_finishes,
       count(*) filter (where outcome = 'unclassified') as needs_review,
       round(count(*) filter (where outcome = 'complete')::numeric / nullif(count(*),0),4) as completion_rate
from matches group by 1 order by 1;
```

For campaign-level match reconciliation, select one room_created event per internal room_id, read its approved source/campaign properties, and left join to each engine’s match rows on room_id before aggregation. Keep unattributed games under unknown. This credits rematches and host transfers to the original room creator. Only export aggregates. GA attributes a host action to the acting browser, so host transfers can change campaign credit there.

For period host counts, aggregate events.event_name = 'room_created' by anonymous_session_id and created_at. Select current-period creators and check EXISTS on an earlier creation for that identifier across all retained history. Exclude null identifiers. Count each qualifying identifier once per period. The creation event stream is best effort and retained for 395 days. A missing event, deleted cookie, shared device or new phone changes historical coverage.

The following read-only query produces weekly host counts from recorded creations. Change 'week' to 'day' for daily reporting. Filtering happens after looking up each browser's first retained creation, so the look-back crosses the reporting boundary.

~~~sql
with creations as (
  select anonymous_session_id, created_at,
         min(created_at) over (partition by anonymous_session_id) as first_creation
  from events
  where event_name = 'room_created' and anonymous_session_id is not null
)
select date_trunc('week', created_at at time zone 'Asia/Manila')::date as week_start,
       count(*) as created_rooms,
       count(distinct anonymous_session_id) as unique_hosts,
       count(distinct anonymous_session_id)
         filter (where created_at > first_creation) as returning_hosts
from creations
where created_at >= now() - interval '90 days'
group by 1 order by 1;
~~~

## Looker Studio configuration

1. In the free Looker Studio report editor add the Google Analytics connector and select the production property. Add Search Console with the verified domain, Web search and Site Impression aggregation. For landing-page analysis add the URL Impression table as a separate source. Add the existing tracker results and verified match-cohort aggregate tabs through the Google Sheets connector. Keep the report owner-controlled.
2. Add a date range selector and filters for source/medium, campaign and game mode where supported. Set currency fields to PHP and label dates with their source timezone. Use Date for daily charts and ISO Year Week for weekly charts.
3. On Acquisition, chart Total users over time and Sessions by Session source / medium and Session campaign. Compare first user acquisition with session acquisition in separate tables. Show Search Console impressions, clicks and site CTR on a separate panel. Avoid joining GA visitors to named query rows.
4. On Gameplay, add scorecards with Event count and an Include filter for the exact Event name in the dictionary. For measured hosts use Total users filtered to game_created. For visitor-to-host rate, blend two GA totals with the same date grain and filters, numerator filtered to game_created and denominator unfiltered. Divide only when denominator is positive. Retrieve weekly unique-user totals at weekly grain. Add exact starts, normal finishes and SUM(completed)/SUM(started) from the cohort sheet.
5. On Retention and demand, show first-party distinct repeat hosts, GA observed returning_host users, premium views and interest. Break share down by share_method, and report invite link copies and opens separately. Use a GA funnel exploration for ordered view→interest. In Looker, two independent filtered totals provide a descriptive ratio only.
6. For the campaign table use the Apps Script aggregate at its documented grain. Join campaign-plan metadata by source/medium/campaign and creative only when both sides have it. Test a single known campaign, a zero denominator, a rematch and a reporting-week boundary before sharing. Owner-controlled access and connector credentials are required to populate real data. [Looker Studio GA connector](https://docs.cloud.google.com/data-studio/connect-to-google-analytics)

### Production report pages

| Page | Source and chart configuration |
| --- | --- |
| Executive overview | GA4 daily Total users, Sessions and users with game_created. Add first-party completed matches when a verified aggregate is available. Show the last complete Manila date. |
| Acquisition by platform | GA4 Sessions with Session source / medium, by day. Keep direct, referral and unassigned visible. |
| Campaign performance | Hub → Daily Campaign Performance. Use date, social platform, campaign ID, content ID, published URL and the measured campaign outcomes. An empty results tab means unavailable. |
| Gameplay conversion funnel | GA4 observed users at page_view, game_created, game_started and game_completed. Use an ordered GA4 funnel exploration for user progression. Use first-party match cohorts for the completion rate. |
| Retention | Distinct confirmed repeat host browsers from the first-party weekly aggregate and observed GA4 users with returning_host. Daily unique counts cannot be added to obtain weekly users. |
| Sharing and invitations | GA4 event counts for share by share_method, invite_link_copied, invite_opened and game_joined. Each describes a different action. |
| Premium purchase interest | GA4 event counts and observed users for premium_viewed and premium_interest, grouped by premium_pack_type. Revenue is unavailable. |
| Organic search | Search Console Site Impression for clicks, impressions and CTR by date. Use URL Impression separately for public landing pages. |

Use a separate GA property for Preview QA. For a production smoke check, tag each fresh host and guest landing with utm_source=internal_qa, utm_medium=referral and utm_campaign=internal_qa. Exclude session source or campaign internal_qa from acquisition and gameplay charts and filter the corresponding creation source out of first-party match cohorts. The tracker imports only matching marketing calendar rows. Record the smoke window for reconciliation. GA4's internal traffic IP rule can additionally classify checks from a stable office IP. Display unavailable for missing sources, incomplete periods and zero-denominator ratios.
