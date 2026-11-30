# Before and after

Captured with `scripts/screenshots.mjs` on a local dev server set up like production (in-memory rooms,
Mutation Machine on, payments off), iPhone 14 size (390×844) unless noted. "Before" is `origin/main`
(37dedb3); "after" is `sprint-1-revival`. Both runs play the same scripted 2-phone Couple game and a
3-phone Circle game. Folders: `screenshots/before`, `screenshots/after`.
The images (17 MB) are not in the repository; they are kept locally in `../UsVsUs-audit/sprint-1-screenshots/`.

Full-page captures ("-full") draw the pinned Start bar in the middle of the page; that's how
full-page screenshots handle sticky elements. `24-rematch-lobby-scrolled` shows what the phone really shows.

| Screen | Before | After | What changed |
| ------ | ------ | ----- | ------------ |
| Home | 01-home · full | 01-home · full | "Start a game" opens Mind Match's Who's playing (was: scroll down to the game list). "Friends join with a link · No app to install". "Perfect for" chips removed. |
| Who's playing | 02 | 02 | Unchanged. |
| Create room | 03 | 03 | Looks the same; the nickname is prefilled next time. |
| Lobby, waiting | 04 | 04 | Title first, then one line on the game (kept for people who arrive by link); "No app needed" under the code; Start pinned to the bottom. |
| Invite page | 05 | 05 | Same look; now records an `invite_opened` visit. |
| Lobby, full | 06 · full | 06 · full | Big code box shrinks to "Everyone's in 🎉 · Code …"; Start is on screen without scrolling. |
| Lobby, guest | 07 | 07 | Same hierarchy changes. |
| Round intro | couple | couple | "Starting in 6…" with a countdown ring; starts by itself. Sound button in the header. |
| Question | mind reader | mind reader | Unchanged layout (sound button added). |
| Reveal | mind reader · this or that | mind reader · this or that | Streak callout ("🔥 3 in a row!") stamps in, bigger; sound at the flip. The 1.5 s drumroll (ring + ticks) plays before this frame. |
| Scoreboard | couple | couple | Unchanged. |
| Wrapped (host) | 20 · full | 20 · full | "Ana knows you better 👑" instead of "You win! 🏆"; roast leads; compact Us Score; **Rematch above the fold**; "Dare your friends"; details moved below. |
| Wrapped (guest) | 21 | 21 | Same, from the other side ("You know Lem better 👑"). |
| Share card | 22 | 22 | Headline matches the app; roast near the top; plot-twist block when there is one; invite footer "Play free at … · no app needed"; sections spread evenly. |
| Rematch lobby | 23 full | 23 full · 24 scrolled | "Coming soon · Date Night Deep Dive · I'd play this" (payments off). |
| Circle | round intro · reveal · Wrapped | round intro · reveal · Wrapped | Same changes for groups; Wrapped leads with the roast and "The great divide". |
| Desktop home (1280×800) | 40 | 40 | Same column layout; new hero copy. |
| Not a member (desktop) | 41 | 41 | Unchanged. |

Not in screenshots: sounds (cue choice is unit-tested; an E2E test checks the mute setting sticks; not yet heard on real phones), the
drumroll animation itself (it's mid-animation for 1.5 s), and the admin dashboard (covered by
`sprint1.spec.ts` with an accessibility scan).

The scripted players always pick the first option, so they usually agree; real players will see the
"biggest plot twist" block on Wrapped and the share card far more often than these shots suggest.
