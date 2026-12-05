import { describe, expect, it } from "vitest";
import { faqItems } from "@/lib/faq";
import { GAMES } from "@/lib/games";
import { OCCASIONS } from "@/lib/occasions";
import { homeStructuredData, jsonLd, llmsText } from "@/lib/seo";

const ORIGIN = "https://us-vs-us-chi.vercel.app";

describe("structured data", () => {
  it("describes the site, the games and every FAQ answer", () => {
    const data = homeStructuredData(ORIGIN, [GAMES.quiz, GAMES.chaos], faqItems(true));
    const types = data["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["WebSite", "WebApplication", "FAQPage"]);
    const faq = data["@graph"][2] as { mainEntity: { name: string }[] };
    expect(faq.mainEntity.map((q) => q.name)).toEqual(faqItems(true).map((f) => f.question));
  });

  it("can't be closed early by text inside it", () => {
    const out = jsonLd({ text: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ text: "</script><script>alert(1)</script>" });
  });
});

describe("FAQ", () => {
  it("leaves Mutation Machine out where it's switched off", () => {
    expect(faqItems(false).some((f) => f.question.includes("Mutation Machine"))).toBe(false);
    expect(faqItems(true).length).toBe(faqItems(false).length + 1);
  });
});

describe("llms.txt", () => {
  it("links every occasion page and answers every FAQ", () => {
    const text = llmsText(ORIGIN, [GAMES.quiz], OCCASIONS, faqItems(false));
    for (const o of OCCASIONS) expect(text).toContain(`${ORIGIN}/play/${o.slug}`);
    for (const f of faqItems(false)) expect(text).toContain(f.answer);
    expect(text.startsWith("# Us vs. Us\n")).toBe(true);
  });
});
