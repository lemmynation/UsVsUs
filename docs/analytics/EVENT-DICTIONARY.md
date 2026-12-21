# Event dictionary

All enabled GA4 events require affirmative browser consent and an eligible environment. A name in this table describes one browser observation. Use the application records for game totals. Event payloads are constructed from an allowlist. No room, player, host, or match identifier is sent to Google.

| GA4 event | When to count one | Parameters and interpretation |
| --- | --- | --- |
| `page_view` | First permitted view of a reportable route, then client navigation. A real document reload is another view. | Fixed origin, coarse path and title, safe previous page. Private invites map to /join/invite and games to /room. Admin, checkout, Party Screen, API and unknown paths are excluded. |
| `support_kofi_click` | Activation of the external Ko-fi link after consent | `placement` is `home`, `quiz_results` or `chaos_results`. Uses the existing coarse page location. Measures interest only. No payment, amount or revenue is inferred. |
| `create_game_click` | Enabled creation form submitted | Host and game mode. Failed attempts still count here. |
| `game_created` | Successful create API response | Host and mode. Counts a new hosted room, including rooms that never start. One per newly created room. |
| `join_game_click` | Nickname form submitted to join a room | Guest. Looking up a code alone does not submit membership. |
| `game_joined` | Successful new membership | Guest. API marks existing membership on reconnect. The creator is excluded. |
| `game_started` | Host wins the lobby-to-game transition for a quiz or chain match | Mode, host role, observed player count. A started rematch is another game. |
| `game_completed` | Host receives the winning normal finish or chain recap transition | One per completed match, including rematches. Reveals, guest polling, reconnects and result views cannot emit it. If the response is lost, use the authoritative match row. |
| `game_abandoned` | A quiz roster change wins the state transition that ends play early for insufficient players | Mode, acting player's role and pre-action roster size. Browser closure, timeout, idle screens and ordinary host transfer provide no reliable abandonment signal. |
| `play_again` | Server reopens a finished room for a rematch | Host. An already-reopened lobby returns no event. The new-room CTA is tracked separately by the existing first-party play_again_clicked event. |
| `returning_host` | Same anonymous application session creates a new room after a prior confirmed room creation in retained event history | One per returning creation. Use distinct users for a GA estimate of hosts. Same-day repeat hosting qualifies. No session hash goes to Google. |
| `share` | Invite/results native share resolves or a link is successfully copied | share_method = native or copy. It measures a successful handoff. Receipt by a friend is unknown. Downloads and cancelled prompts are excluded. |
| `invite_link_copied` | Invite link clipboard write succeeds | A subset of share. Avoid adding both totals. |
| `invite_opened` | A joinable invitation is displayed | Once per invite per tab session. Manual code lookups, unavailable/expired rooms and current members redirected to their game are excluded. |
| `premium_viewed` | A host sees a locked pack selection or coming-soon offer | premium_pack_type = standard or coming_soon. Once per room in the tab. |
| `premium_interest` | Host taps the coming-soon interest or price button | Count once per room/pack in the tab. Existing first-party events distinguish the two buttons. No revenue is implied. |

## Shared dimensions

Game modes are couple, friends and circle. Roles are host and guest. Player count is bounded to 1–10. Approved acquisition fields carry the prefixes first_ and session_ for source, medium, campaign, content, term and id. Register only dimensions you intend to use. Raw links, referrer hosts, user-entered strings, nicknames, answers, purchase references and credentials have no payload slot.

## Reserved ecommerce contracts

The TypeScript CommerceContract in lib/analytics/measurement.ts describes currency PHP, value in pesos, and catalog items with item_id, price and quantity. A future begin_checkout can follow a real checkout creation. A future purchase requires a provider-verified settled payment, an opaque non-restorable transaction identifier and durable idempotency on that transaction. Never reuse a checkout, entitlement restore or credential token. Both names are outside the active dispatch union. Payment activation and commercial release require a separate owner decision.
