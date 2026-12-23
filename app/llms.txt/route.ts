import { chainReactionsEnabled } from "@/lib/env";
import { faqItems } from "@/lib/faq";
import { GAMES } from "@/lib/games";
import { occasions } from "@/lib/occasions";
import { llmsText } from "@/lib/seo";
import { siteOrigin } from "@/lib/site";

/** Plain-text summary for AI assistants and answer engines (llmstxt.org). */
export function GET() {
  const chaos = chainReactionsEnabled();
  const games = chaos ? [GAMES.quiz, GAMES.chaos] : [GAMES.quiz];
  return new Response(llmsText(siteOrigin(), games, occasions(chaos), faqItems(chaos)), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
