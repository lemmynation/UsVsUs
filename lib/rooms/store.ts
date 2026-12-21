import type { QuestionHistory } from "@/lib/game/question-picker";
import type {
  GamePosition,
  GameResponse,
  GameRound,
  GameSession,
  GameType,
  PlayerAnswer,
  Question,
  ScoreEntry,
  WrappedReport,
} from "@/types/game";
import type { MatchPlan } from "@/lib/chaos/plan";
import type { ChaosWrappedReport } from "@/lib/chaos/wrapped";
import type { ChaosPosition } from "@/lib/chaos/state-machine";
import type { ChaosContribution, ChaosMatch, ChaosScoreEntry, ContributionPayload } from "@/types/chaos";
import type { PartyDisplay } from "@/types/party";
import type { OwnedPack, Payment, PaymentProviderName, RestoreOutcome } from "@/types/premium";
import type { Experience, Mode, Player, Room } from "@/types/room";

export interface AnalyticsEvent {
  anonymousSessionId: string | null;
  roomId: string | null;
  eventName: string;
  properties: Record<string, unknown>;
  createdAt: string;
}

/** A player's rating of a finished game (1 = not for us … 4 = loved it). */
export type FeedbackRating = 1 | 2 | 3 | 4;

export interface FeedbackEntry {
  mode: Mode;
  game: "mind_match" | "mutation_machine";
  rating: FeedbackRating;
  comment: string | null;
  createdAt: string;
}

/** Anything older than these timestamps (ISO) is removed by `cleanupExpiredData`. */
export interface CleanupCutoffs {
  /** Rooms whose expiry is before this, with everything in them. */
  rooms: string;
  questionHistory: string;
  events: string;
  paymentEvents: string;
  feedback: string;
}

export interface CleanupResult {
  rooms: number;
  questionHistory: number;
  events: number;
  paymentEvents: number;
  feedback: number;
}

/**
 * Persistence boundary for rooms. Implementations must enforce the hard
 * invariants (capacity, open status, unique active nickname, host handover)
 * atomically — rules.ts gives friendly errors first, the store is the backstop
 * for races between concurrent requests.
 */
export interface RetainedCounts {
  rooms: number;
  expired: number;
  players: number;
  sessions: number;
  finished: number;
  matches: number;
  recaps: number;
  payments: number;
  entitlements: number;
}

export interface RoomStore {
  /** Private reporting only. Counts across all retained activity, independent of event filters. */
  retainedCounts(at: string): Promise<RetainedCounts>;
  ratingSample(since: string, limit: number): Promise<number[]>;
  createRoom(input: {
    joinCode: string;
    mode: Mode;
    /** Defaults to Quick Party. */
    experience?: Experience;
    name: string | null;
    expiresAt: string;
    now: string;
    host: { nickname: string; sessionTokenHash: string };
  }): Promise<{ room: Room; host: Player } | "join_code_taken">;

  getRoomById(id: string): Promise<Room | null>;
  getRoomByCode(joinCode: string): Promise<Room | null>;

  /** All players in the room, including kicked ones. */
  listPlayers(roomId: string): Promise<Player[]>;

  addPlayer(input: {
    roomId: string;
    nickname: string;
    sessionTokenHash: string;
    maxPlayers: number;
    now: string;
  }): Promise<Player | "room_full" | "room_not_open" | "nickname_taken">;

  /**
   * LOBBY → IN_GAME and create the game session with its planned rounds, all atomically.
   * Re-checks status and player count under the room lock.
   */
  startGame(input: {
    roomId: string;
    minPlayers: number;
    rounds: Array<{ gameType: GameType; questionIds: string[]; subjectPlayerIds: Array<string | null> }>;
    now: string;
    /** Premium pack: the room's entitlement is re-checked atomically with the start. */
    packSlug?: string;
  }): Promise<
    | { session: GameSession; rounds: GameRound[] }
    | "not_in_lobby"
    | "wrong_experience"
    | "not_enough_players"
    | "pack_locked"
  >;

  /** The room's most recent game session, if any. */
  getLatestGame(roomId: string): Promise<{ session: GameSession; rounds: GameRound[] } | null>;

  listResponses(roundId: string, questionId: string): Promise<GameResponse[]>;

  /** Every answer in a game (for the Wrapped report). */
  listSessionResponses(sessionId: string): Promise<GameResponse[]>;

  /** The game's frozen Wrapped report, if it has been saved. */
  getWrapped(sessionId: string): Promise<WrappedReport | null>;

  /** Every finished game's Wrapped report in this room, oldest first (for the series score). */
  listRoomWrapped(roomId: string): Promise<WrappedReport[]>;

  /**
   * Saves the Wrapped report once. If one is already saved (a racing request
   * got there first) that one is kept and returned, so everyone sees the same.
   */
  saveWrapped(sessionId: string, report: WrappedReport, now: string): Promise<WrappedReport>;

  /** Locked-in points and badges for a whole game. */
  listScores(sessionId: string): Promise<ScoreEntry[]>;

  /**
   * Records an answer only while that exact question is open. Must hold off a
   * concurrent advance (Supabase: row lock) so no answer lands after the reveal.
   * A second answer from the same player is ignored ("duplicate").
   */
  submitResponse(input: {
    sessionId: string;
    roundId: string;
    roundIndex: number;
    questionIndex: number;
    questionId: string;
    playerId: string;
    answer: PlayerAnswer;
    now: string;
  }): Promise<"ok" | "duplicate" | "not_open">;

  /**
   * Compare-and-swap: moves the session to `next` only if its stateVersion still
   * equals `expectedVersion`. Finishing also moves the room to WRAPPED.
   */
  advanceGame(input: {
    sessionId: string;
    expectedVersion: number;
    next: GamePosition;
    now: string;
  }): Promise<GameSession | "stale">;

  /**
   * Locks in points/badges for a revealed question. Idempotent per player per
   * question; entries for players who have left are skipped.
   */
  recordScores(sessionId: string, entries: ScoreEntry[]): Promise<void>;

  /**
   * Rematch: WRAPPED → LOBBY for the same group, atomically (only from WRAPPED), and
   * pushes the expiry out to at least `expiresAt` so the next game has a full day.
   */
  reopenRoom(input: { roomId: string; expiresAt: string }): Promise<"reopened" | "not_wrapped">;

  /** Moves host from one player to another only if `fromPlayerId` is still host. */
  transferHost(roomId: string, fromPlayerId: string, toPlayerId: string): Promise<boolean>;

  getQuestions(): Promise<Question[]>;

  /** Per-question view counts across the given players (by session hash). */
  getQuestionHistory(sessionTokenHashes: string[]): Promise<Map<string, QuestionHistory>>;

  recordQuestionSeen(sessionTokenHashes: string[], questionId: string, now: string): Promise<void>;

  kickPlayer(playerId: string): Promise<void>;

  /** Deletes the player; hands host to the earliest remaining player, or abandons an empty room. */
  removePlayer(playerId: string): Promise<void>;

  touchPlayer(playerId: string, now: string): Promise<void>;

  hasHostedBefore(anonymousId: string, before: string): Promise<boolean>;
  recordEvent(event: AnalyticsEvent): Promise<void>;

  /** Events since `sinceIso`, oldest first, at most `limit`. */
  listEvents(sinceIso: string, limit: number): Promise<AnalyticsEvent[]>;

  /**
   * Retention (design doc §15): deletes expired rooms and everything in them, old
   * question history, old events and old webhook ids. Paid payment records are kept,
   * unlinked from the room; unpaid ones go with it.
   */
  cleanupExpiredData(cutoffs: CleanupCutoffs): Promise<CleanupResult>;

  /**
   * Counts one request against a fixed window shared by every server instance.
   * True while `key` is within `max` hits per `windowMs`.
   */
  hitRateLimit(key: string, max: number, windowMs: number, now: string): Promise<boolean>;

  /**
   * One rating per player per game; sending again replaces the rating. A null comment
   * keeps any comment already saved (a rating tap can land after the comment).
   * Exactly one of `sessionId` (Mind Match) and `chaosMatchId` (Mutation Machine) is set.
   */
  saveFeedback(input: {
    roomId: string;
    sessionId: string | null;
    chaosMatchId?: string | null;
    playerId: string;
    mode: Mode;
    rating: FeedbackRating;
    comment: string | null;
    now: string;
  }): Promise<void>;

  /** Feedback since `sinceIso`, newest first, at most `limit`. */
  listFeedback(sinceIso: string, limit: number): Promise<FeedbackEntry[]>;

  // --- Chain Reactions (UsVsUs 4.2) ---

  /**
   * LOBBY → IN_GAME and the match with its frozen plan, atomically, under the room lock.
   * Re-checks status, experience and player count.
   */
  startChainMatch(input: {
    roomId: string;
    minPlayers: number;
    gameId: string;
    plan: MatchPlan;
    now: string;
  }): Promise<ChaosMatch | "not_in_lobby" | "wrong_experience" | "not_enough_players">;

  /** The room's most recent match, if any. */
  getLatestChainMatch(roomId: string): Promise<ChaosMatch | null>;

  /**
   * Stores (or replaces, until the step closes) a contribution. Must hold off a
   * concurrent advance so nothing lands after a step closes. Same idempotency key
   * again = a retry ("duplicate"). The assignment is re-checked against the plan.
   */
  submitContribution(input: {
    matchId: string;
    step: number;
    chain: number;
    playerId: string;
    payload: ContributionPayload;
    bytes: number;
    idempotencyKey: string;
    now: string;
  }): Promise<"ok" | "duplicate" | "not_open" | "not_assigned">;

  listContributions(matchId: string): Promise<ChaosContribution[]>;

  /** Compare-and-swap on stateVersion. Reaching RECAP also moves the room to WRAPPED. */
  advanceChainMatch(input: {
    matchId: string;
    expectedVersion: number;
    next: ChaosPosition;
    now: string;
  }): Promise<ChaosMatch | "stale">;

  /** Locks in points; idempotent per (player, step, chain, reason). Players who left are skipped. */
  recordChainScores(matchId: string, entries: ChaosScoreEntry[]): Promise<void>;

  listChainScores(matchId: string): Promise<ChaosScoreEntry[]>;

  /** Saves the match's Group Wrapped once; a second (racing) save keeps the first. Returns the stored one. */
  saveChaosWrapped(matchId: string, report: ChaosWrappedReport): Promise<ChaosWrappedReport>;

  // --- Party Screen (UsVsUs 4.2 Sprint 2) ---

  /** A TV asking to be paired. "code_taken" = another TV is showing that code right now. */
  createDisplay(input: {
    pairingCodeHash: string;
    tokenHash: string;
    expiresAt: string;
    now: string;
  }): Promise<PartyDisplay | "code_taken">;

  /**
   * The host approves a TV's code, atomically: the code is single use and must not be
   * expired, the room must be live and have fewer than `maxDisplays` TVs.
   */
  approveDisplay(input: {
    roomId: string;
    pairingCodeHash: string;
    playerId: string;
    maxDisplays: number;
    now: string;
  }): Promise<PartyDisplay | "invalid_code" | "too_many_displays" | "room_closed">;

  getDisplayByToken(tokenHash: string): Promise<PartyDisplay | null>;

  /** The room's approved TVs, oldest first. */
  listRoomDisplays(roomId: string): Promise<PartyDisplay[]>;

  /** Disconnects one of the room's TVs. False if it wasn't an approved TV of this room. */
  revokeDisplay(roomId: string, displayId: string): Promise<boolean>;

  touchDisplay(displayId: string, now: string): Promise<void>;

  // --- Premium (Phase 5) ---

  /**
   * Opens a pending payment for a room's pack, atomically refusing if the pack is
   * already unlocked or the game has started. A recent pending payment that
   * already has a checkout page is returned instead (`reused`).
   */
  createPayment(input: {
    roomId: string;
    packSlug: string;
    provider: PaymentProviderName;
    amountMinor: number;
    currency: "PHP";
    playerId: string;
    now: string;
  }): Promise<{ payment: Payment; reused: boolean } | "already_unlocked" | "not_in_lobby" | "pack_not_found">;

  attachCheckout(paymentId: string, checkoutId: string, checkoutUrl: string): Promise<void>;
  getPayment(paymentId: string): Promise<Payment | null>;
  getPaymentByCheckoutId(checkoutId: string): Promise<Payment | null>;
  listPendingPayments(roomId: string): Promise<Payment[]>;

  /**
   * Marks a provider-verified payment paid and unlocks its pack for the room —
   * exactly once. "duplicate" = paid, but the room already had the pack.
   */
  grantEntitlement(
    paymentId: string,
    providerPaymentId: string | null,
    now: string,
  ): Promise<"granted" | "already" | "duplicate" | "not_found">;

  /** Pack slugs the room has unlocked. */
  listEntitlements(roomId: string): Promise<string[]>;

  /**
   * Packs follow your phone: unlocks in this room every pack the given session
   * bought (for the room's mode). Idempotent; returns how many were newly unlocked.
   * Buying a pack (`grantEntitlement`) also records the buyer's ownership.
   */
  claimOwnedPacks(roomId: string, sessionTokenHash: string, now: string): Promise<number>;

  /** Packs this session owns, each with the payment that bought it (its restore code). Newest first. */
  listOwnedPacks(sessionTokenHash: string): Promise<OwnedPack[]>;

  /**
   * Gives this session the pack a paid payment bought (restore on a new phone). Atomic: one
   * payment can own its pack on at most `MAX_PHONES_PER_PURCHASE` sessions.
   */
  restoreOwnedPack(paymentId: string, sessionTokenHash: string, now: string): Promise<RestoreOutcome>;

  /** True the first time a provider event id is seen (webhook dedupe). */
  recordPaymentEvent(provider: PaymentProviderName, eventId: string, now: string): Promise<boolean>;
}
