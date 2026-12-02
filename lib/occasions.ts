import { msg } from "@/lib/i18n";
import type { GameKey } from "@/lib/games";
import type { Mode } from "@/types/room";

/**
 * Campaign landing pages (/play/<slug>): one per occasion people search for or get a link to.
 * Copy only, and only promises what the free game does today. Each page starts the right room.
 */
export interface Occasion {
  slug: string;
  emoji: string;
  /** English <title> and description for search and link previews (metadata isn't translated). */
  title: string;
  description: string;
  headline: string;
  pitch: string;
  points: string[];
  game: GameKey;
  mode: Mode;
}

export const OCCASIONS: Occasion[] = [
  {
    slug: "couples",
    emoji: "💞",
    title: "Couples quiz game: how well do you know each other? — Us vs. Us",
    description:
      "A free couples game for date night or long distance. Answer about each other on your own phones and see who knows who better.",
    headline: msg("How well do you really know each other?"),
    pitch: msg("A quiz about the two of you. Answer secretly, guess what your partner said, and see who wins."),
    points: [
      msg("Works on date night or on a long-distance video call"),
      msg("About 10 minutes, free, no app"),
      msg("Ends with a recap you can share"),
    ],
    game: "quiz",
    mode: "couple",
  },
  {
    slug: "barkada",
    emoji: "🔥",
    title: "Barkada party game on your phones — Us vs. Us",
    description:
      "Who in the group chat is most likely to…? A free party game for 3–10 friends. Share a link, everyone plays on their own phone.",
    headline: msg("Who in the GC is most likely to…?"),
    pitch: msg("Vote on each other, guess each other's answers, and find out who really knows the group."),
    points: [
      msg("3–10 players, each on their own phone"),
      msg("Votes stay anonymous: only the totals show"),
      msg("Perfect for hangouts, sleepovers and group calls"),
    ],
    game: "quiz",
    mode: "circle",
  },
  {
    slug: "family",
    emoji: "🏡",
    title: "Family game night on your phones — Us vs. Us",
    description:
      "A free family party game for 3–10 players. Guess each other's answers and vote on who's most likely to. No app needed.",
    headline: msg("Family game night, no board needed"),
    pitch: msg("Titas, cousins, lolos: everyone joins with a link and plays on their own phone."),
    points: [
      msg("3–10 players, each on their own phone"),
      msg("Easy to learn: tap an answer, then laugh at the reveal"),
      msg("About 10 minutes a game, rematch for new questions"),
    ],
    game: "quiz",
    mode: "circle",
  },
  {
    slug: "christmas-party",
    emoji: "🎄",
    title: "Christmas party game for friends, family and the office — Us vs. Us",
    description:
      "A free Christmas party game everyone plays on their own phone. 3–10 players per room, ready in a minute.",
    headline: msg("A Christmas party game everyone can play"),
    pitch: msg("No props, no app. Open a room, share the code on the TV or the group chat, and play."),
    points: [
      msg("3–10 players per room; bigger party, more rooms"),
      msg("Ready in a minute, about 10 minutes a game"),
      msg("Winners and highlights in a shareable recap"),
    ],
    game: "quiz",
    mode: "circle",
  },
];

export const findOccasion = (slug: string) => OCCASIONS.find((o) => o.slug === slug);
