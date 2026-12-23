import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportPath } from "@/lib/analytics/measurement";
import { faqItems } from "@/lib/faq";
import { BUNDLED_QUESTIONS } from "@/lib/game/questions";
import { GAMES } from "@/lib/games";
import { occasions } from "@/lib/occasions";
import { homeStructuredData, jsonLd, llmsText, occasionStructuredData } from "@/lib/seo";

const ORIGIN = "https://playusvsus.com";

describe("structured data", () => {
  it("describes who runs the site, the games and every FAQ answer", () => {
    const data = homeStructuredData(ORIGIN, [GAMES.quiz, GAMES.chaos], faqItems(true), "hi@example.com");
    const types = data["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["Organization", "WebSite", ["VideoGame", "WebApplication"], "FAQPage"]);
    const faq = data["@graph"][3] as { mainEntity: { name: string }[] };
    expect(faq.mainEntity.map((q) => q.name)).toEqual(faqItems(true).map((f) => f.question));
    expect(data["@graph"][2]).toMatchObject({ numberOfPlayers: { minValue: 2, maxValue: 10 } });
  });

  it("places a landing page under the home page", () => {
    const [breadcrumb] = occasionStructuredData(ORIGIN, occasions(true)[0])["@graph"];
    expect(breadcrumb).toMatchObject({
      itemListElement: [
        { position: 1, item: `${ORIGIN}/` },
        { position: 2, name: "Couples quiz game: how well do you know each other?", item: `${ORIGIN}/play/couples` },
      ],
    });
  });

  it("can't be closed early by text inside it", () => {
    const out = jsonLd({ text: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ text: "</script><script>alert(1)</script>" });
  });
});

describe("landing pages", () => {
  const pages = occasions(true);

  it("leaves the drawing game out where Mutation Machine is switched off", () => {
    expect(occasions(false).some((o) => o.slug === "drawing-game")).toBe(false);
    expect(pages.length).toBe(occasions(false).length + 1);
  });

  it.each(pages.filter((o) => o.game === "quiz").map((o) => [o.slug, o] as const))(
    "%s shows only free questions its rooms really ask",
    (_slug, o) => {
      expect(o.questions.length).toBeGreaterThanOrEqual(10);
      for (const id of o.questions) {
        const q = BUNDLED_QUESTIONS.find((question) => question.id === id);
        expect(q?.active, id).toBe(true);
        expect(q!.pack, id).toBeUndefined();
        expect(q!.modes, id).toEqual(expect.arrayContaining(o.mode ? [o.mode] : ["couple", "friends", "circle"]));
      }
    },
  );

  it("never repeats copy or questions across pages, so none is a near-copy of another", () => {
    for (const all of [
      pages.map((o) => o.title),
      pages.map((o) => o.description),
      pages.map((o) => o.headline),
      pages.flatMap((o) => o.questions),
      [...faqItems(true), ...pages.flatMap((o) => o.faq)].map((f) => f.question),
    ]) {
      expect(new Set(all).size).toBe(all.length);
    }
  });

  it("fits search results and is counted in analytics", () => {
    for (const o of pages) {
      expect(o.description.length, o.slug).toBeLessThanOrEqual(160);
      expect(reportPath(`/play/${o.slug}`)).toBe(`/play/${o.slug}`);
    }
  });
});

describe("FAQ", () => {
  it("leaves Mutation Machine out where it's switched off", () => {
    expect(faqItems(false).some((f) => f.question.includes("Mutation Machine"))).toBe(false);
    expect(faqItems(true).length).toBe(faqItems(false).length + 1);
  });
});

describe("llms.txt", () => {
  it("links every landing page and answers every FAQ", () => {
    const pages = occasions(false);
    const text = llmsText(ORIGIN, [GAMES.quiz], pages, faqItems(false));
    for (const o of pages) expect(text).toContain(`${ORIGIN}/play/${o.slug}`);
    for (const f of [...faqItems(false), ...pages.flatMap((o) => o.faq)]) expect(text).toContain(f.answer);
    expect(text.startsWith("# Us vs. Us\n")).toBe(true);
  });
});

describe("Google Search Console", () => {
  it("keeps the file that proves we own the site", () => {
    const file = "google50f7f50de8a858ec.html";
    expect(readFileSync(`public/${file}`, "utf8").trim()).toBe(`google-site-verification: ${file}`);
  });
});

describe("IndexNow", () => {
  it("has one key file, named after the key inside it", () => {
    const files = readdirSync("public").filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
    expect(files).toHaveLength(1);
    expect(readFileSync(`public/${files[0]}`, "utf8")).toBe(files[0].slice(0, -4));
  });
});
