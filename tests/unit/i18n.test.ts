import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TITLE_EMOJI } from "@/lib/chaos/wrapped";
import { CHAOS_CONTENT } from "@/lib/chaos/content";
import { CATEGORY_META } from "@/lib/game/presentation";
import { ROASTS, translateRoast } from "@/lib/game/wrapped";
import { faqItems } from "@/lib/faq";
import { GAMES, HOME_DEMO, howToPlay } from "@/lib/games";
import { isLanguage, isLoaded, LANGUAGES, loadLanguage, translate, translatePrompt, type Language } from "@/lib/i18n";
import { occasions } from "@/lib/occasions";
import { shortTitle } from "@/lib/seo";
import { PACKS } from "@/lib/premium/catalog";
import { ROOM_ERRORS, errorMessage } from "@/lib/rooms/errors";

const sources = ["app", "components", "lib/game", "lib/chaos"].flatMap((root) =>
  readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => readFileSync(`${root}/${file}`, "utf8")),
);

/** Every literal passed to t("…"), msg("…") or <T text="…">, plus the data-driven copy those render. */
function usedKeys(): string[] {
  const literal = /(?:\b(?:t|msg)\(\s*|<T\s+text=)"((?:[^"\\]|\\.)*)"/g;
  const inSource = sources.flatMap((source) => [...source.matchAll(literal)].map((m) => JSON.parse(`"${m[1]}"`)));
  const games = Object.values(GAMES).flatMap((g) => [
    g.pitch,
    g.players,
    g.duration,
    g.example.label,
    ...g.example.lines,
    ...g.howToPlay,
    ...howToPlay(g, "circle"),
    ...g.audiences.flatMap((a) => [a.label, a.players, a.tagline]),
  ]);
  const errors = [...Object.values(ROOM_ERRORS).map((e) => e.message), errorMessage("unknown")];
  const results = [
    ...Object.values(CATEGORY_META).map((c) => c.label),
    ...Object.values(ROASTS).flat(),
    ...Object.keys(TITLE_EMOJI),
    // Highlight verbs frozen in a Wrapped report.
    "said",
    "guessed",
    "picked",
  ];
  const landing = occasions(true).flatMap((o) => [
    o.title,
    o.headline,
    o.pitch,
    ...o.points,
    ...o.faq.flatMap((f) => [f.question, f.answer]),
  ]);
  const faq = faqItems(true).flatMap((f) => [f.question, f.answer]);
  const packs = PACKS.flatMap((p) => [p.tagline, ...p.perks]);
  // Tab titles the phone translates. "Lobby", "My packs" read the same; legal, TV and admin stay English.
  const titles = [
    "Us vs. Us — Free online party game for couples and friends",
    "Start a game — Us vs. Us",
    "Join a game — Us vs. Us",
    "You're invited — Us vs. Us",
    "Team-building game for work and events — Us vs. Us",
  ];
  return [
    ...results,
    ...inSource,
    ...games,
    ...errors,
    ...landing,
    ...faq,
    ...packs,
    ...titles,
    HOME_DEMO.question,
    HOME_DEMO.answer,
    HOME_DEMO.miss,
  ];
}

const DICTIONARIES: Record<string, Record<string, string>> = Object.fromEntries(
  await Promise.all(LANGUAGES.filter((l) => l.code !== "en").map(async (l) => [l.code, await loadLanguage(l.code)])),
);

type Question = { prompt: string; options: { label: string }[]; award?: string; pack?: string };

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("translations", () => {
  it.each(Object.entries(DICTIONARIES))("%s covers every string with the same placeholders", (_code, dictionary) => {
    expect(usedKeys().filter((key) => !(key in dictionary))).toEqual([]);
    for (const [key, value] of Object.entries(dictionary)) expect(placeholders(value), key).toEqual(placeholders(key));
  });

  it.each(Object.entries(DICTIONARIES))(
    "%s covers every free question and Mutation Machine card",
    (_code, dictionary) => {
      const questions = readdirSync("content/questions")
        .flatMap((file) => JSON.parse(readFileSync(`content/questions/${file}`, "utf8")) as Question[])
        .filter((q) => !q.pack);
      const content = [
        ...questions.flatMap((q) => [q.prompt, ...q.options.map((o) => o.label), ...(q.award ? [q.award] : [])]),
        ...CHAOS_CONTENT.objects.map((o) => o.label),
        ...CHAOS_CONTENT.mutations.flatMap((m) => [m.label, m.drawHint]),
      ];
      expect(content.filter((key) => !(key in dictionary))).toEqual([]);
    },
  );

  it.each(Object.entries(DICTIONARIES))(
    "%s: UI wording only overrides content where the meaning matches",
    (code, merged) => {
      const content = JSON.parse(readFileSync(`content/i18n/${code}.json`, "utf8")) as Record<string, string>;
      // Checked by hand: same meaning either way.
      const fine = ["Travel", "Romance", "Host"];
      expect(Object.keys(content).filter((key) => merged[key] !== content[key] && !fine.includes(key))).toEqual([]);
    },
  );

  it.each(Object.entries(DICTIONARIES))("%s keeps the brand at the end of landing-page titles", (_code, dictionary) => {
    // Links to the pages cut it off (shortTitle).
    for (const o of occasions(true)) expect(shortTitle(dictionary[o.title])).not.toBe(dictionary[o.title]);
  });

  it("keeps unsupported language keys out of the loader and its cache", async () => {
    for (const key of ["unknown", "en-PH", "FIL", ...Object.getOwnPropertyNames(Object.prototype)]) {
      expect(isLanguage(key)).toBe(false);
      // Check the loader's own boundary even if a caller skips the language check.
      expect(await loadLanguage(key as Language)).toEqual({});
      expect(isLoaded(key as Language)).toBe(false);
    }
  });

  it("uses the Filipino UI wording when a question option has the same key", () => {
    expect(translate("fil", "Romance")).toBe("Romansa");
  });

  it("finds a question again after the server filled in the name", () => {
    const t = (text: string) => translate("fil", text);
    expect(translatePrompt("Ana's travel style?", ["Ben", "Ana"], t)).toBe("Estilo ni Ana sa pagbiyahe?");
    expect(translatePrompt("a's travel style?", ["a"], t)).toBe("Estilo ni a sa pagbiyahe?");
  });

  it("translates a frozen roast, including one naming a player", () => {
    const players = [{ id: "a", nickname: "Ana", points: 0, awards: [] }];
    const roast = ROASTS.circleHog[0].replaceAll("{name}", "Ana");
    const t = (text: string, vars?: Record<string, string | number>) => translate("fil", text, vars);
    expect(translateRoast({ roast, players }, t)).toBe(t(ROASTS.circleHog[0], { name: "Ana" }));
    expect(translateRoast({ roast, players }, t)).not.toBe(roast);
  });

  it("fills placeholders and falls back to English", () => {
    expect(translate("fil", "Start {name}", { name: "X" })).toBe("Simulan ang X");
    expect(translate("fil", "Not translated {n}", { n: 2 })).toBe("Not translated 2");
    expect(translate("en", "Start {name}", { name: "X" })).toBe("Start X");
  });
});
