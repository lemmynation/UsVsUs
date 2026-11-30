# Commercial validation playtest (Sprint 1)

Goal: find out whether **strangers** (not our friends) finish a game, play again without being
asked, and pull new people in. Nothing here is "validated" until those behaviours show up in
`/admin/metrics` from independent players.

## Who

- **30–50 players in 10–15 groups**, at least two thirds of them strangers.
- Primary audience: **couples** (8–10 pairs). Secondary: **barkadas of 4–8** (3–5 groups).
- Mix of phones: iPhone and Android, including at least 3 older or low-end Androids.
- Recruit outside our circle: couple / relationship Facebook groups, r/Philippines, campus orgs,
  Discord communities. Thank-you: ₱50 GCash per completed group (budget about ₱750).

## Tag every channel

Give each channel its own link, so the dashboard separates them (sources table):

```
https://us-vs-us-chi.vercel.app/?utm_source=fb-couples&utm_campaign=beta1
https://us-vs-us-chi.vercel.app/?utm_source=reddit&utm_campaign=beta1
https://us-vs-us-chi.vercel.app/?utm_source=friends&utm_campaign=beta1   ← our own friends, kept apart
```

Invites from inside the game are tagged `invite` automatically; shared results are tagged `wrapped`.

## Schedule (3 weeks)

| Week | What | Our involvement |
| ---- | ---- | --------------- |
| 1 | 4–6 moderated sessions (video call or in person), following `docs/playtest.md`: don't explain, watch, note where people hesitate | Watch only |
| 1–2 | Unmoderated: post the tagged links, no instructions beyond "play it with your partner / barkada" | None |
| 2–3 | Silence. Watch whether groups come back by themselves (D1, D7) and bring others in (invites, dares) | None |
| 3 | 5 short interviews: "What would you be disappointed to lose?" / "Who would you play this with next?" | Ask, don't pitch |

## Success criteria (keep building if met by **strangers**)

| Metric (dashboard) | Bar |
| ------------------ | --- |
| Completion — started games that reach Wrapped | ≥ 70% |
| Rematch rate — finished rooms that rematch | ≥ 40% |
| Day 7 — new players who play again on day 7 | ≥ 15% |
| Returning — new players active on 2+ days | ≥ 25% |
| Invite conversion — rooms that shared an invite and got someone in | ≥ 60% |
| Share rate (incl. dares) — finished rooms that shared | ≥ 20% |
| Pack interest — rooms shown "Coming soon" that tapped "I'd play this" | ≥ 15% |
| Feedback average | ≥ 3.3 of 4 ("Liked it" or better) |

Stop and rethink if completion < 50% or rematch < 20%: fix confusion before adding anything.

## Telling real demand from friends being nice

- Compare the `friends` source with stranger sources in the sources table. Only stranger numbers count.
- Count **unprompted behaviour** only: a second game on another day, an invite that brings someone
  new, a dare link that leads to a new room, a tap on a pack. Compliments don't count.
- Watch the `wrapped` and `invite` source rows: new players arriving from them means the game
  spreads on its own.
- In interviews, ask about the last time they played, not whether they'd play again.

## What we watch for in sessions

- First 60 seconds: did anyone ask "what do I do?" On which screen?
- Did the round start by itself feel rushed? (6 s auto-start)
- Did the reveal get a reaction out loud? Did sound help or annoy (did anyone turn it on)?
- Did they tap Rematch without being told? Did anyone tap "Dare your friends"?
- Phone problems: names of phone model and browser for anything broken (especially in-app
  browsers like Messenger).
