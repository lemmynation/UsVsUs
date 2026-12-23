import { msg } from "@/lib/i18n";
import type { FaqItem } from "@/lib/faq";
import type { GameKey } from "@/lib/games";
import type { Mode } from "@/types/room";

/**
 * Landing pages (/play/<slug>): one per thing people search for or get a link to.
 * Copy only, and only promises what the free game does today. Each page starts the right room.
 * A new page needs its own purpose, questions and answers: near-copies count as spam to search engines.
 * Also add its path to reportPath (lib/analytics/measurement.ts).
 */
export interface Occasion {
  slug: string;
  emoji: string;
  /** <title> for search and link previews, ending in " — Us vs. Us"; also the text of links to the page. */
  title: string;
  /** Description for search and link previews (metadata isn't translated). */
  description: string;
  headline: string;
  pitch: string;
  points: string[];
  game: GameKey;
  /** Left out where every mode fits: the button then asks who's playing. */
  mode?: Mode;
  /** Ids of real free questions to show (content/questions). The drawing game shows its mutation cards instead. */
  questions: string[];
  faq: FaqItem[];
}

const ALL: Occasion[] = [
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
    questions: [
      "mr-name-s-idea-of-a-perfect-date",
      "mr-how-does-name-like-to-show-love",
      "mr-name-s-favorite-way-to-make-up-after-a-fight",
      "mr-what-gift-would-make-name-happiest",
      "mr-name-s-dream-place-to-live-together",
      "mr-when-name-misses-you-they",
      "mr-how-does-name-act-when-you-re-sick",
      "mr-where-would-name-want-your-next-date",
      "mr-what-song-would-name-dedicate-to-you",
      "mr-name-s-favorite-photo-of-the-two-of-you-is-from",
    ],
    faq: [
      {
        question: msg("How does the couples quiz work?"),
        answer: msg(
          "You take turns answering about yourselves while the other one guesses. Every match scores points, and the reveal shows who knows who better.",
        ),
      },
      {
        question: msg("Will we get the same questions again?"),
        answer: msg("The game picks questions you haven't had yet first, so a rematch feels fresh."),
      },
    ],
  },
  {
    slug: "long-distance",
    emoji: "📞",
    title: "Long-distance couples game to play on a video call — Us vs. Us",
    description:
      "A free game for long-distance couples. Stay on the call, open the link on both phones, answer in secret and see who knows who better.",
    headline: msg("Date night, even when you're far apart"),
    pitch: msg("Stay on the call, open the link on both phones, and find out who knows who better."),
    points: [
      msg("Each of you plays on your own phone, wherever you are"),
      msg("Answers stay hidden until you've both picked"),
      msg("About 10 minutes, free, no app"),
    ],
    game: "quiz",
    mode: "couple",
    questions: [
      "tot-long-distance-video-call-or-voice-call",
      "tot-love-letter-or-surprise-gift",
      "tot-date-night-dress-up-or-pajamas",
      "tot-plan-the-date-or-be-surprised",
      "tot-after-a-fight-talk-it-out-now-or-cool-down-first",
      "tot-anniversary-big-celebration-or-quiet-night",
      "tot-couple-trip-adventure-or-relax",
      "tot-cook-together-or-eat-out",
      "tot-pet-names-or-real-names",
      "tot-slow-dance-or-silly-dance",
    ],
    faq: [
      {
        question: msg("How do we play on a video call?"),
        answer: msg(
          "Start the call, then one of you opens a room and sends the link. Keep the call on a laptop or on speaker while you both play in your phone's browser.",
        ),
      },
      {
        question: msg("Do we have to be online at the same time?"),
        answer: msg(
          "Yes. You get each question together, and the answers are revealed once you've both picked, so choose a time that suits you both.",
        ),
      },
    ],
  },
  {
    slug: "best-friends",
    emoji: "🤝",
    title: "Best friend quiz: how well do you know each other? — Us vs. Us",
    description:
      "A free two-player quiz for best friends. Answer about yourself, guess your friend's answers and see who knows who better. No app, no sign-up.",
    headline: msg("How well do you know your best friend?"),
    pitch: msg(
      "A quiz for two friends. Answer in secret, guess what your friend said, and settle who knows who better.",
    ),
    points: [
      msg("Questions about habits, food, trips and group chats"),
      msg("You take turns: one answers, the other guesses"),
      msg("Ends with a recap you can share"),
    ],
    game: "quiz",
    mode: "friends",
    questions: [
      "mr-in-the-friend-group-name-is-the",
      "mr-name-s-role-in-a-group-project",
      "mr-name-would-survive-a-zombie-movie-by",
      "mr-in-the-group-chat-name-mostly-sends",
      "mr-how-does-name-cheer-up-a-sad-friend",
      "mr-name-would-be-famous-for",
      "mr-what-does-name-bring-to-a-potluck",
      "mr-what-game-would-name-want-at-a-party",
      "mr-name-s-go-to-hangout-outfit",
      "mr-name-s-favorite-hangout-spot",
    ],
    faq: [
      {
        question: msg("Do I have to write the questions?"),
        answer: msg(
          "No. The questions are ready, and you answer about yourselves as you play. There's no quiz to fill in and send first.",
        ),
      },
      {
        question: msg("Can more than two friends play?"),
        answer: msg(
          "This quiz is for two. For 3 to 10 friends, choose Circle when you start a game and vote on who's most likely to instead.",
        ),
      },
    ],
  },
  {
    slug: "most-likely-to",
    emoji: "👀",
    title: "Who's most likely to: free online group game — Us vs. Us",
    description:
      "Play Who's Most Likely To online with 3–10 people. Everyone votes in secret on their own phone, then the group's pick is revealed. Free, no app.",
    headline: msg("Who's most likely to…? Let the group vote"),
    pitch: msg("Everyone votes in secret on their own phone, then you all see who got picked."),
    points: [
      msg("3–10 players, each on their own phone"),
      msg("Most-likely votes stay anonymous: only the totals show"),
      msg("The questions come to you, so nobody has to read out a list"),
    ],
    game: "quiz",
    mode: "circle",
    questions: [
      "ml-be-late",
      "ml-become-a-millionaire",
      "ml-leave-a-message-on-read",
      "ml-get-lost-even-with-gps",
      "ml-survive-a-zombie-apocalypse",
      "ml-send-a-message-to-the-wrong-chat",
      "ml-laugh-at-the-worst-possible-moment",
      "ml-cry-at-a-commercial",
      "ml-plan-a-trip-and-never-actually-go",
      "ml-fall-asleep-first-at-a-sleepover",
      "ml-win-a-game-show",
      "ml-adopt-five-pets",
      "ml-lose-their-phone-while-holding-it",
      "ml-go-viral-online",
      "ml-say-yes-to-every-invite",
    ],
    faq: [
      {
        question: msg("How do you play Who's Most Likely To online?"),
        answer: msg(
          "The same question shows on every phone. Everyone votes for someone in the group, and the reveal shows how many votes each person got.",
        ),
      },
      {
        question: msg("Can people see who I voted for?"),
        answer: msg("No. In a group of 3 or more, only the totals show. Nobody sees who voted for whom."),
      },
    ],
  },
  {
    slug: "this-or-that",
    emoji: "⚖️",
    title: "This or That: free online game for friends — Us vs. Us",
    description:
      "Play This or That online with your partner, your friends or a group of up to 10. Pick in secret, then compare. Free questions, no app, no sign-up.",
    headline: msg("This or That: who picks the same as you?"),
    pitch: msg("Two options, one tap. Choose in secret, then see who's on your side."),
    points: [
      msg("2–10 players, each on their own phone"),
      msg("Food, travel, habits and a few hard choices"),
      msg("About 10 minutes, free, no app"),
    ],
    game: "quiz",
    questions: [
      "tot-coffee-or-milk-tea",
      "tot-beach-or-mountains",
      "tot-early-bird-or-night-owl",
      "tot-call-or-text",
      "tot-cats-or-dogs",
      "tot-fancy-dinner-or-street-food",
      "tot-plan-every-detail-or-wing-it",
      "tot-horror-movie-or-rom-com",
      "tot-superpower-fly-or-teleport",
      "tot-know-the-future-or-change-the-past",
      "tot-be-famous-or-be-rich",
      "tot-save-it-or-treat-yourself",
      "tot-sunrise-or-sunset",
      "tot-no-phone-for-a-week-or-no-internet-for-a-week",
      "tot-free-food-forever-or-free-travel-forever",
    ],
    faq: [
      {
        question: msg("How do you play This or That online?"),
        answer: msg(
          "Everyone picks one of two options in secret. With two players, you also guess what the other one picked, for points. In a group, you see how everyone split.",
        ),
      },
      {
        question: msg("Is the whole game This or That?"),
        answer: msg(
          "No. It's one of three rounds. In the others, you guess each other's answers or vote on who's more likely to do something.",
        ),
      },
    ],
  },
  {
    slug: "drawing-game",
    emoji: "✏️",
    title: "Online drawing and guessing game for friends — Us vs. Us",
    description:
      "A free online drawing game for 2–10 players. Draw something, someone secretly changes it, and the others guess what changed. No app needed.",
    headline: msg("Draw it. Someone changes it. Guess what changed."),
    pitch: msg(
      "A drawing game: everyone draws something, someone secretly changes it, and the others guess what changed.",
    ),
    points: [
      msg("2–10 players, each on their own phone"),
      msg("Can't draw? Type a short description instead"),
      msg("The reveal replays every drawing, step by step"),
    ],
    game: "chaos",
    questions: [],
    faq: [
      {
        question: msg("Do I need to be good at drawing?"),
        answer: msg("No. Rough sketches make it funnier, and you can type a short description instead of drawing."),
      },
      {
        question: msg("Is it like the drawing telephone game?"),
        answer: msg(
          "It's related: drawings get passed around. The twist is that players change them on purpose, and the others work out what it was and what changed.",
        ),
      },
    ],
  },
  {
    slug: "barkada",
    emoji: "🔥",
    title: "Barkada party game on your phones — Us vs. Us",
    description:
      "Who in the group chat is most likely to…? A free party game for 3–10 friends. Share a link, everyone plays on their own phone.",
    headline: msg("Who in the GC is most likely to…?"),
    pitch: msg("Vote on who's most likely to, pick This or That, and see what the group really thinks."),
    points: [
      msg("3–10 players, each on their own phone"),
      msg("Most-likely votes stay anonymous: only the totals show"),
      msg("Perfect for hangouts, sleepovers and group calls"),
    ],
    game: "quiz",
    mode: "circle",
    questions: [
      "ml-know-all-the-chismis-first",
      "ml-reply-omw-while-still-at-home",
      "ml-start-the-videoke-and-never-let-go-of-the-mic",
      "ml-plan-the-next-barkada-trip",
      "ml-start-a-group-chat-drama-by-accident",
      "ml-say-next-time-and-mean-never",
      "ml-suggest-a-food-trip-at-midnight",
      "ml-know-everyone-s-crush",
      "tot-barkada-outing-beach-or-videoke",
      "tot-last-slice-of-pizza-take-it-or-offer-it",
    ],
    faq: [
      {
        question: msg("What can a barkada play without cards or props?"),
        answer: msg(
          "All you need is a phone each. The game brings the questions, counts the votes and shows the results, so nobody has to keep score.",
        ),
      },
      {
        question: msg("What happens at the end of a game?"),
        answer: msg("You get a Wrapped recap with the badges each person won, and you can share it."),
      },
    ],
  },
  {
    slug: "family",
    emoji: "🏡",
    title: "Family game night on your phones — Us vs. Us",
    description:
      "A free family party game for 3–10 players. Vote on who's most likely to and pick This or That, each on your own phone. No app needed.",
    headline: msg("Family game night, no board needed"),
    pitch: msg("Titas, cousins, lolos: everyone joins with a link and plays on their own phone."),
    points: [
      msg("3–10 players, each on their own phone"),
      msg("Easy to learn: tap an answer, then laugh at the reveal"),
      msg("About 10 minutes a game, rematch for new questions"),
    ],
    game: "quiz",
    mode: "circle",
    questions: [
      "ml-start-a-dance-at-a-family-party",
      "ml-organize-the-reunion",
      "ml-remember-everyone-s-birthday",
      "ml-cook-for-everyone",
      "ml-bring-home-the-most-pasalubong",
      "ml-give-the-best-advice",
      "ml-ask-for-extra-rice",
      "ml-keep-old-photos-forever",
      "tot-sinigang-or-adobo",
      "tot-reunion-catch-up-quietly-or-relive-the-chaos",
    ],
    faq: [
      {
        question: msg("Can kids play?"),
        answer: msg(
          "Players need to be at least 13, and anyone under 18 needs permission from a parent or guardian. The free questions stay friendly: habits, food, travel and funny moments.",
        ),
      },
      {
        question: msg("What if someone doesn't have a smartphone?"),
        answer: msg(
          "They can join from a tablet or laptop. Any device with a web browser works, as long as each player has their own.",
        ),
      },
    ],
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
    questions: [
      "ml-win-the-exchange-gift",
      "tot-exchange-gift-practical-or-funny",
      "ml-be-the-last-one-to-leave-the-party",
      "tot-at-a-party-dance-floor-or-snack-table",
      "ml-bring-food-nobody-asked-for",
      "ml-be-the-official-group-photographer",
      "ml-collect-money-for-the-gift",
      "tot-group-photo-candid-or-posed",
      "ml-arrive-early-and-wait-for-everyone",
      "tot-host-the-party-or-just-attend",
    ],
    faq: [
      {
        question: msg("How do we play with more than 10 people?"),
        answer: msg(
          "Split into rooms of 3 to 10 and play side by side. Each room gets its own results, so you can compare at the end.",
        ),
      },
      {
        question: msg("What do we need for the party?"),
        answer: msg(
          "One phone per player and an internet connection. There's nothing to print, buy or set up beforehand.",
        ),
      },
    ],
  },
];

/** The pages that exist: the drawing game's only where Mutation Machine is on. */
export const occasions = (chaos: boolean): Occasion[] => ALL.filter((o) => chaos || o.game !== "chaos");
