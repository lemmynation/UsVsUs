/** Funnel events from the design doc (section 14) that exist so far. */
export const SERVER_EVENTS = [
  "room_created",
  "player_joined",
  "player_exited",
  "feedback_submitted",
  "round_entered",
  "reveal_entered",
  "reveal_advanced",
  "owner_report_viewed",
  "game_started",
  "question_answered",
  "game_completed",
  "game_abandoned",
  "checkout_started",
  "purchase_succeeded",
  "purchase_failed",
  "pack_restored",
  "rematch_started",
  "reaction_sent",
  // Chain Reactions (UsVsUs 4.2)
  "chaos_match_started",
  "contribution_submitted",
  "chaos_step_skipped",
  "chaos_match_completed",
  // Party Screen (UsVsUs 4.2 Sprint 2)
  "party_screen_pair_requested",
  "party_screen_pair_approved",
  "party_screen_disconnected",
  // Technical health (design doc §14)
  "join_failed",
  "api_timing",
  "server_error",
  "client_error",
] as const;

/** Events the browser may report itself. Anything else is rejected. */
export const CLIENT_EVENTS = [
  "landing_view",
  "creation_initiated",
  "mode_selected",
  "invite_shared",
  "wrapped_viewed",
  "wrapped_shared",
  "play_again_clicked",
  "premium_pack_viewed",
  // Sprint 1 validation: someone opened an invite link (/join/<code>), and "I'd play this" on a pack
  // shown as coming soon while payments are off.
  "invite_opened",
  "premium_interest",
  // "I'd pay ₱99" on the same card: interest at the proposed price, counted apart.
  "premium_price_interest",
  // Sent when a phone gets its connection back (it can't report while offline).
  "connection_restored",
  // Phase 1 B2B demand test: someone opened /teams, and tapped "Email us" there.
  "teams_view",
  "teams_inquiry",
] as const;

export type ServerEventName = (typeof SERVER_EVENTS)[number];
export type ClientEventName = (typeof CLIENT_EVENTS)[number];
