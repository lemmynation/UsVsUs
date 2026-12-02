# Phase 3: marketing and customer acquisition

Nothing here gets posted, sent or paid for without your OK. Organic first. Paid ads only after the funnel
below works.

## What exists in the product

| Piece                                  | Where                                                                     | Tracks                                                  |
| -------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| Occasion landing pages                 | `/play/couples`, `/play/barkada`, `/play/family`, `/play/christmas-party` | `landing_view` with source                              |
| Team page                              | `/teams`                                                                  | `teams_view` with source, `teams_inquiry`               |
| Invite link + QR (TV)                  | lobby                                                                     | `invite_shared`, `invite_opened`, joins tagged `invite` |
| Share card + "dare your friends"       | Wrapped                                                                   | `wrapped_shared`, visits tagged `wrapped`               |
| First-touch attribution                | `uvu_src` cookie, 30 days                                                 | rooms credited to the visit's source                    |
| Sitemap + per-page titles/descriptions | `/sitemap.xml`                                                            | search                                                  |

Always link with `?utm_source=<channel>` (lower-case, from the table below). `/admin/metrics` →
Growth shows visits → rooms → finished games per source.

## Positioning

**"How well do you really know your people?"** A party game played on everyone's own phone, in
about 10 minutes, free, no app.

- Couples: "Who knows who better?" Built for date night and long distance.
- Barkada: "Who in the GC is most likely to…?" The anonymous vote is the hook.
- Family / Christmas: no props, works on the TV with the QR code, lolos can play.
- Teams: an icebreaker for the Christmas party that needs zero setup.

Avoid: "AI", "the best", made-up player counts, and other games' names in ads.

## Channels and tags

| Channel                         | `utm_source`          | Why                                        | Cost |
| ------------------------------- | --------------------- | ------------------------------------------ | ---- |
| Facebook couple / LDR groups    | `fb-couples`          | biggest PH couple audience; ask admins     | free |
| Facebook barkada / campus pages | `fb-barkada`          | GC culture                                 | free |
| r/Philippines weekly thread     | `reddit`              | honest feedback                            | free |
| TikTok (own account)            | `tiktok`              | reveal moments film well                   | free |
| Instagram / FB Reels            | `reels`               | same clips, cross-posted                   | free |
| Campus orgs                     | `campus`              | December org parties                       | free |
| Discord servers                 | `discord`             | online groups                              | free |
| LinkedIn (your profile)         | `linkedin`            | HR and office Christmas parties → `/teams` | free |
| Shared results                  | `wrapped` (automatic) | the loop we're testing                     | free |

## 30-day calendar (3 Dec – 1 Jan, Christmas season)

Week 1 runs the beta rules in `docs/sprint-2/CAMPAIGN.md` (moderated sessions, fix blockers). Weeks 2–4
are public. One post per channel per week at most. Never ask people to rematch or come back (that would
spoil the retention numbers).

| Day    | Do                                                                           | Link                                      |
| ------ | ---------------------------------------------------------------------------- | ----------------------------------------- |
| 3–6    | 3–4 watched sessions (friends, tagged `moderated`). Fix anything that blocks | —                                         |
| 7      | TikTok #1 "Couple reveal" (concept A). Pin a comment with the link           | `/play/couples?utm_source=tiktok`         |
| 8      | Post in 2 couple FB groups (copy C1)                                         | `/play/couples?utm_source=fb-couples`     |
| 9      | Reels: cross-post #1                                                         | `…?utm_source=reels`                      |
| 10     | Campus orgs: "Christmas party game" message (copy C3)                        | `/play/christmas-party?utm_source=campus` |
| 11     | TikTok #2 "Most likely to" (concept B)                                       | `/play/barkada?utm_source=tiktok`         |
| 12     | Barkada FB pages (copy C2)                                                   | `/play/barkada?utm_source=fb-barkada`     |
| 13     | LinkedIn post (copy C4)                                                      | `/teams?utm_source=linkedin`              |
| 14     | **Review 1**: funnel by source; drop the weakest channel                     | —                                         |
| 15     | TikTok #3 "Tita plays" (concept C)                                           | `/play/family?utm_source=tiktok`          |
| 16     | r/Philippines weekly thread (copy C5)                                        | `/?utm_source=reddit`                     |
| 17     | Reminder in the best FB group from week 2 (once)                             | same as before                            |
| 18     | Discord: 2 servers you're in                                                 | `/play/barkada?utm_source=discord`        |
| 19     | TikTok #4 "Office party in 60 s" (concept D)                                 | `/play/christmas-party?utm_source=tiktok` |
| 20     | LinkedIn follow-up: one real screenshot from a team test                     | `/teams?utm_source=linkedin`              |
| 21     | **Review 2**: feedback form sent once; book 5 interviews                     | —                                         |
| 22–24  | Christmas party push: reels + campus + family groups                         | `/play/christmas-party?utm_source=…`      |
| 25     | No posting                                                                   | —                                         |
| 26–29  | TikTok #5 "Year-end Wrapped" (concept E); 5 interviews                       | `/play/barkada?utm_source=tiktok`         |
| 30     | New Year's Eve: one reel only                                                | `/play/family?utm_source=reels`           |
| 31 / 1 | **Final review**: fill in the decision table below                           | —                                         |

## Copy (ready to paste; edit freely)

**C1 Couples (FB group).** "Made a little game for couples 💞 You each answer questions about each other on
your own phones, then the reveal shows who really knows who. About 10 minutes, free, no app or sign-up.
Would love to hear if it's fun for you two: [link]. (Admins: happy to remove if not allowed.)"

**C2 Barkada.** "Who in your GC is most likely to forget a birthday? 😅 A free party game for 3–10 friends:
everyone plays on their own phone, votes stay anonymous, and you get a recap to roast each other with.
[link]"

**C3 Campus / Christmas party.** "Looking for a game for the org Christmas party? Us vs. Us runs on
everyone's phone: open a room, put the QR code on the projector, 10 people per room (open a few rooms for
bigger groups). Free. [link]"

**C4 LinkedIn (teams).** "Planning the team Christmas party? I built a quick party game where colleagues
guess each other's answers and vote on 'who's most likely to'. Phones only, no app, no sign-up, 10 minutes a
round. If you'd like to try it with your team, I'll help set it up: [link]"

**C5 Reddit.** "I made a free web party game for barkadas and couples (no app, no sign-up), and I'm looking
for honest feedback before adding paid packs. What's confusing? What's boring? [link]"

## Short-video concepts (15–30 s, vertical, real phones, no stock footage)

| #   | Concept              | Hook (first 2 s)                         | Shows                                                                     |
| --- | -------------------- | ---------------------------------------- | ------------------------------------------------------------------------- |
| A   | Couple reveal        | "She thinks I'd order… WHAT?"            | Two phones, both answer, the reveal stamp lands, a reaction               |
| B   | Most likely to       | "Who's most likely to cry at a wedding?" | 5 friends vote, the anonymous totals appear, everyone looks at one person |
| C   | Tita plays           | "Taught my tita a phone game in 10 s"    | Scan the QR on the TV, she taps, she wins the round                       |
| D   | Office party in 60 s | "Christmas party, zero prep"             | Projector QR, 10 colleagues join, scoreboard                              |
| E   | Year-end Wrapped     | "Our barkada's 2026 Wrapped"             | The share card, scrolling highlights                                      |

Film with real players who said yes on camera (18+). Never show answers or names they didn't agree to
share. Use reveal moments, not menus.

## Paid ads (later, only if the gate below is met)

- Start with ₱300/day for 5 days on Meta, one ad set per occasion page, the best organic clip as the
  creative. Turn on a pixel only together with a cookie consent banner (not built; needs your decision).
- Stop rule: if cost per finished game is above ₱40 after ₱1,500, pause.

## Decision table (fill in on 1 Jan)

| Question                                | Answer         | Then                                       |
| --------------------------------------- | -------------- | ------------------------------------------ |
| Finished games from independent sources | __             | < 100 → fix the funnel before any spend    |
| Best source by finished games per visit | __             | double down there in January               |
| Price-interest taps (₱99)               | __ of __ hosts | < 10% → test the pack offer, not the price |
| Paid purchases (once PayMongo is live)  | __             | ≥ 5 → keep going; 0 → interview 5 hosts    |
| Team inquiries / paid events            | __ / __        | ≥ 1 paid → start the Phase 4 build         |
