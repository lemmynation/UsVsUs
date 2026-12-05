import type { FaqItem } from "@/lib/faq";
import type { GameMeta } from "@/lib/games";
import type { Occasion } from "@/lib/occasions";

/** The one-line pitch search results and AI answers should repeat. */
export const SITE_DESCRIPTION =
  "Us vs. Us is a free party game for couples, friends and family, played on your phones. No app, no sign-up: share a link and find out who really knows who.";

/** schema.org data for the home page: the site, the game, and its FAQ (English, like all metadata). */
export function homeStructuredData(origin: string, games: GameMeta[], faq: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${origin}/#website`, name: "Us vs. Us", url: `${origin}/`, inLanguage: "en" },
      {
        "@type": "WebApplication",
        "@id": `${origin}/#game`,
        name: "Us vs. Us",
        url: `${origin}/`,
        description: SITE_DESCRIPTION,
        applicationCategory: "GameApplication",
        genre: "Party game",
        operatingSystem: "Any (web browser)",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
        audience: { "@type": "PeopleAudience", audienceType: "Couples, friends, families and teams" },
        hasPart: games.map((g) => ({ "@type": "Game", name: g.name, description: g.pitch })),
      },
      {
        "@type": "FAQPage",
        "@id": `${origin}/#faq`,
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };
}

/** JSON for a <script type="application/ld+json">: "<" escaped so no text can close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, String.raw`\u003c`);

/** /llms.txt (llmstxt.org): a plain summary AI assistants can read and cite. */
export function llmsText(origin: string, games: GameMeta[], occasions: Occasion[], faq: FaqItem[]): string {
  const lines = [
    "# Us vs. Us",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Play at ${origin}/ on any phone browser. Rooms hold 2 to 10 players; a game takes about 10 minutes.`,
    "",
    "## Games",
    "",
    ...games.flatMap((g) => [
      `### ${g.name}`,
      "",
      `${g.pitch} ${g.players}, ${g.duration}.`,
      "",
      ...g.howToPlay.map((step) => `- ${step}`),
      "",
    ]),
    "## Pages",
    "",
    `- [Home](${origin}/): pick a game and start a room`,
    ...occasions.map((o) => `- [${o.title.replace(/ — Us vs\. Us$/, "")}](${origin}/play/${o.slug}): ${o.description}`),
    `- [For teams](${origin}/teams): team-building, Christmas parties and events`,
    `- [Privacy](${origin}/privacy): no accounts; game data is deleted after a while`,
    "",
    "## FAQ",
    "",
    ...faq.flatMap((f) => [`**${f.question}**`, f.answer, ""]),
  ];
  return lines.join("\n");
}
