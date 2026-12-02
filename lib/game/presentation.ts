/**
 * Display copy that depends on game data. Deterministic (design doc §7: a short
 * deterministic reaction in MVP; AI copy can come later). Question text itself
 * always comes from the question bank, never from here. Scores are framed as a
 * game, never as a compatibility measure.
 */
import type {
  GameType,
  PlayerAnswer,
  QuestionCategory,
  QuestionOption,
  QuestionReveal,
  WrappedReport,
} from "@/types/game";
import type { Mode } from "@/types/room";
import { isTwoPlayer } from "./engines";
import { english, msg, type Translate } from "@/lib/i18n";

/**
 * Which sound a phone plays when the answers flip (lib/sound.ts cues), or none.
 * You scored → "hit" ("streak" when you're on a run); 2-player and you didn't → a comic
 * "miss" (a Mind Reader subject hears it when their partner guessed wrong). In Circle only
 * the badge winners hear anything — nine "womps" at once would be noise.
 */
export function revealCue(input: {
  mode: Mode;
  meId: string;
  myRole: "subject" | "predictor" | "player" | null;
  reveal: QuestionReveal;
  streak: number;
  streakCallout: number;
}): "hit" | "streak" | "miss" | null {
  const { mode, meId, myRole, reveal } = input;
  const scored = (reveal.points[meId] ?? 0) > 0 || (reveal.award?.playerIds.includes(meId) ?? false);
  if (scored) return input.streak >= input.streakCallout ? "streak" : "hit";
  if (!isTwoPlayer(mode)) return null;
  if (myRole === "subject") {
    // You can't score on your own question: it's about whether they read you.
    return Object.values(reveal.points).some((p) => p > 0) ? "hit" : "miss";
  }
  return "miss";
}

export const GAME_TYPE_META: Record<GameType, { title: string; emoji: string }> = {
  mind_reader: { title: "Mind Reader", emoji: "🔮" },
  this_or_that: { title: "This or That", emoji: "⚖️" },
  most_likely: { title: "Who's More Likely", emoji: "👉" },
};

export const CATEGORY_META: Record<QuestionCategory, { label: string; emoji: string }> = {
  food: { label: "Food", emoji: "🍜" },
  travel: { label: "Travel", emoji: "✈️" },
  habits: { label: "Habits", emoji: "🔁" },
  money: { label: "Money", emoji: "💸" },
  memories: { label: "Memories", emoji: "📸" },
  personality: { label: "Personality", emoji: "🌀" },
  romance: { label: "Romance", emoji: "💘" },
  chaos: { label: "Chaos", emoji: "🌪️" },
};

/**
 * The Wrapped headline. `meId` makes it "You win!" on the winner's own phone; the
 * share image passes null so it reads right for anyone who sees it.
 */
export function wrappedHeadline(report: WrappedReport, meId: string | null, t: Translate = english): string {
  if (report.endedEarly) return t("Game over");
  const winners = report.winnerIds;
  if (!winners || winners.length === 0) return t("That's a wrap!");
  if (winners.length > 1) return t("It's a tie! 🤝");
  const nick = (id: string) => report.players.find((p) => p.id === id)?.nickname;
  const winner = winners[0];
  // 2-player points measure who read the other better, so say that — "You win!" sat oddly
  // next to a low team Us Score ("strangers who share a Wi-Fi password").
  const other = report.mode !== "circle" ? report.players.find((p) => p.id !== winner) : undefined;
  if (other) {
    if (winner === meId) return t("You know {name} better 👑", { name: other.nickname });
    if (other.id === meId) return t("{name} knows you better 👑", { name: nick(winner) ?? t("They") });
    return t("{name} knows {other} better 👑", { name: nick(winner) ?? t("Someone"), other: other.nickname });
  }
  if (winner === meId) return t("You win! 🏆");
  return t("{name} wins! 🏆", { name: nick(winner) ?? t("Someone") });
}

/**
 * "Lem", "Lem & Ana", "Lem, Ana & Ben". With `maxNamed`, bigger groups read as
 * "4-way tie" so a share card row never turns into a wall of names.
 */
export function formatNames(names: string[], maxNamed = Infinity, t: Translate = english): string {
  if (names.length > maxNamed) return t("{count}-way tie", { count: names.length });
  if (names.length <= 2) return names.join(" & ");
  return `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`;
}

/** Percent of points possible, for breakdown bars. */
export const percentOf = (earned: number, possible: number) =>
  possible > 0 ? Math.round((earned / possible) * 100) : 0;

/** One-line rules for the round intro (design doc S06). */
export function roundRules(gameType: GameType, mode: Mode, t: Translate = english): string {
  switch (gameType) {
    case "mind_reader":
      return t("Take turns: one answers about themselves, the other guesses. A correct guess is 100 points.");
    case "this_or_that":
      return isTwoPlayer(mode)
        ? t("Make your pick, then guess your partner's. A correct guess is 50 points.")
        : t("Pick one. Answers stay hidden until everyone's locked in.");
    case "most_likely":
      return isTwoPlayer(mode)
        ? t("Pick who fits best. If you both pick the same person, you each get 75 points.")
        : t("Vote for who fits best — votes are anonymous. The top pick earns a badge.");
  }
}

export interface RevealTally {
  option: QuestionOption;
  playerIds: string[];
}

/** Groups players under the option they picked (or, for prediction, `field`). */
export function tallyAnswers(
  options: QuestionOption[],
  answers: Array<{ playerId: string; answer: PlayerAnswer }>,
  field: "optionId" | "targetPlayerId" = "optionId",
): RevealTally[] {
  return options.map((option) => ({
    option,
    playerIds: answers.filter((a) => !a.answer.skipped && a.answer[field] === option.id).map((a) => a.playerId),
  }));
}

/** One short headline for a reveal. */
export function revealHeadline(input: {
  gameType: GameType;
  mode: Mode;
  reveal: QuestionReveal;
  options: QuestionOption[];
  subjectPlayerId: string | null;
  nameOf: (playerId: string) => string;
  t?: Translate;
}): string {
  const { gameType, mode, reveal, nameOf, t = english } = input;
  const answers = (reveal.answers ?? []).filter((a) => !a.answer.skipped);
  const scorers = Object.keys(reveal.points);

  switch (gameType) {
    case "mind_reader": {
      const subject = input.subjectPlayerId;
      if (!answers.some((a) => a.playerId === subject))
        return t("{name} kept it a mystery 🤐", { name: subject ? nameOf(subject) : t("They") });
      return scorers.length > 0 ? t("Mind reader! 🔮") : t("Not even close 😅");
    }
    case "this_or_that": {
      if (!isTwoPlayer(mode)) return groupPickHeadline(answers, input.options, t);
      if (answers.length < 2) return t("Only one answer this time.");
      if (scorers.length === 2) return t("You know each other! 🧠");
      if (scorers.length === 1) return t("{name} called it 👀", { name: nameOf(scorers[0]) });
      return t("Plot twist! Nobody guessed right 😅");
    }
    case "most_likely": {
      if (!isTwoPlayer(mode)) {
        if (!reveal.award) {
          return (reveal.votes ?? []).length > 0
            ? t("No clear winner — no badge this time 🤷")
            : t("Nobody voted on this one!");
        }
        const winners = formatNames(reveal.award.playerIds.map(nameOf), Infinity, t);
        return `🏆 ${t(reveal.award.label)} → ${winners}`;
      }
      if (answers.length < 2) return t("Only one vote this time.");
      return scorers.length > 0 ? t("Great minds! 🤝") : t("You see it differently 👀");
    }
  }
}

function groupPickHeadline(answers: Array<{ answer: PlayerAnswer }>, options: QuestionOption[], t: Translate): string {
  if (answers.length === 0) return t("Nobody answered this one!");
  if (answers.length === 1) return t("Only one answer — the rest stayed mysterious.");
  const counts = new Map<string, number>();
  for (const a of answers) counts.set(a.answer.optionId!, (counts.get(a.answer.optionId!) ?? 0) + 1);
  if (counts.size === 1) return t("Total agreement! 🤝");
  const top = Math.max(...counts.values());
  const leaders = [...counts].filter(([, c]) => c === top);
  if (leaders.length > 1) return t("Perfect split! ⚖️");
  return t("Most of you picked {option}", {
    option: t(options.find((o) => o.id === leaders[0][0])?.label ?? msg("the same thing")),
  });
}

/**
 * The round intro's face-off. 2-player modes: you vs. your partner. Circle: you vs.
 * everyone else. Nicknames only (the lobby already shows them to every member).
 */
export function clashSides(
  mode: Mode,
  players: Array<{ id: string; nickname: string }>,
  meId: string,
  t: Translate = english,
): [string, string] {
  const others = players.filter((p) => p.id !== meId);
  if (isTwoPlayer(mode)) return [t("You"), others[0]?.nickname ?? t("Your partner")];
  return [t("You"), others.length === 1 ? t("1 other") : t("{count} others", { count: others.length })];
}
