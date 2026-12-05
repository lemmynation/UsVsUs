import { msg } from "@/lib/i18n";

/**
 * Plain answers to what people ask search engines and AI assistants about the game.
 * Shown on the home page, and reused in its structured data and /llms.txt, so all three
 * say the same thing. Only state what the free game does today (same rule as lib/occasions.ts).
 */
export interface FaqItem {
  question: string;
  answer: string;
  /** Only shown where Mutation Machine is on. */
  chaos?: boolean;
}

const ALL: FaqItem[] = [
  {
    question: msg("What is Us vs. Us?"),
    answer: msg(
      "A free party game for couples, friends and family. Everyone plays on their own phone in the browser: answer questions about each other and find out who really knows who.",
    ),
  },
  {
    question: msg("How many people can play?"),
    answer: msg("2 to 10 players per room. For a bigger group, open a few rooms side by side."),
  },
  {
    question: msg("Do we need to download an app or sign up?"),
    answer: msg(
      "No. The host opens a room and shares a link or a 6-character code. Everyone joins from their phone's browser.",
    ),
  },
  {
    question: msg("Is it free?"),
    answer: msg("Yes, the games are free to play. Extra question packs are optional."),
  },
  {
    question: msg("How long does a game take?"),
    answer: msg("About 10 minutes. Hit Rematch for fresh questions."),
  },
  {
    question: msg("Can we play over a video call?"),
    answer: msg(
      "Yes. Each person plays on their own phone, so it works in the same room or on a long-distance call.",
    ),
  },
  {
    question: msg("What is Mutation Machine?"),
    answer: msg(
      "A drawing game: everyone draws something, someone secretly changes it, and the others guess what changed.",
    ),
    chaos: true,
  },
];

export const faqItems = (chaos: boolean): FaqItem[] => ALL.filter((item) => chaos || !item.chaos);
