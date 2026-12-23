import type { Metadata } from "next";
import type { FaqItem } from "@/lib/faq";
import type { GameMeta } from "@/lib/games";
import type { Occasion } from "@/lib/occasions";
import { MODE_RULES } from "@/lib/rooms/rules";

/** The one-line pitch search results and AI answers should repeat. */
export const SITE_DESCRIPTION =
  "Us vs. Us is a free party game for couples, friends and family, played on your phones. No app, no sign-up: share a link and find out who really knows who.";

/** When the home, landing or team pages last really changed: tells search engines to read them again. */
export const CONTENT_UPDATED = "2026-12-23";

/** A page's name without the brand, for links to it. Translated titles keep the same ending. */
export const shortTitle = (title: string) => title.replace(/ — Us vs\. Us$/, "");

/** Title, description, canonical and link preview for a public page (a page's openGraph replaces the layout's). */
export function pageMetadata(page: { title: string; description: string; path: string }): Metadata {
  const { title, description, path } = page;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Us vs. Us",
      locale: "en_PH",
      url: path,
      title,
      description,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Us vs. Us" }],
    },
  };
}

const faqPage = (url: string, faq: FaqItem[]) => ({
  "@type": "FAQPage",
  "@id": `${url}#faq`,
  mainEntity: faq.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: { "@type": "Answer", text: f.answer },
  })),
});

/** schema.org data for the home page: who runs it, the site, the game, and its FAQ (English, like all metadata). */
export function homeStructuredData(origin: string, games: GameMeta[], faq: FaqItem[], email: string) {
  const publisher = { "@id": `${origin}/#organization` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": publisher["@id"],
        name: "Us vs. Us",
        url: `${origin}/`,
        logo: `${origin}/apple-icon`,
        email,
        // Our own public profiles; add one only once it opens for people who aren't signed in.
        sameAs: [
          "https://www.youtube.com/@playusvsus2",
          "https://www.tiktok.com/@_usvsus",
          "https://www.facebook.com/Playusvsuscom",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: "Us vs. Us",
        // How people type it; also what Google may show as the site's name.
        alternateName: ["UsVsUs", "Us vs Us", "playusvsus.com"],
        url: `${origin}/`,
        inLanguage: "en",
        publisher,
      },
      {
        // Google ignores a lone VideoGame, so it's also a WebApplication.
        "@type": ["VideoGame", "WebApplication"],
        "@id": `${origin}/#game`,
        name: "Us vs. Us",
        url: `${origin}/`,
        description: SITE_DESCRIPTION,
        image: `${origin}/opengraph-image`,
        applicationCategory: "GameApplication",
        genre: "Party game",
        operatingSystem: "Any (web browser)",
        gamePlatform: "Web browser",
        playMode: "MultiPlayer",
        numberOfPlayers: {
          "@type": "QuantitativeValue",
          minValue: MODE_RULES.couple.minPlayers,
          maxValue: MODE_RULES.circle.maxPlayers,
        },
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
        audience: { "@type": "PeopleAudience", audienceType: "Couples, friends, families and teams" },
        publisher,
        hasPart: games.map((g) => ({ "@type": "Game", name: g.name, description: g.pitch })),
      },
      faqPage(`${origin}/`, faq),
    ],
  };
}

/** schema.org data for a landing page: where it sits on the site, and its own FAQ. */
export function occasionStructuredData(origin: string, occasion: Occasion) {
  const url = `${origin}/play/${occasion.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Us vs. Us", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: shortTitle(occasion.title), item: url },
        ],
      },
      faqPage(url, occasion.faq),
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
    ...occasions.map((o) => `- [${shortTitle(o.title)}](${origin}/play/${o.slug}): ${o.description}`),
    `- [For teams](${origin}/teams): team-building, Christmas parties and events`,
    `- [Privacy](${origin}/privacy): no accounts; game data is deleted after a while`,
    "",
    "## FAQ",
    "",
    ...[...faq, ...occasions.flatMap((o) => o.faq)].flatMap((f) => [`**${f.question}**`, f.answer, ""]),
  ];
  return lines.join("\n");
}
