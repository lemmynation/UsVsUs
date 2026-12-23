# Search and AI visibility

What the site does by itself, and what only the owner can do. Nobody can guarantee a #1 spot: a new domain
earns it with useful pages, time, and other sites linking to it.

## What the site does

- Nine landing pages (`lib/occasions.ts`), each for a different search, with its own real questions and answers.
  All text is in the HTML, because most AI crawlers don't run JavaScript.
- Structured data, canonicals, sitemap with dates, `robots.txt` open to every crawler, `/llms.txt`.
- `node scripts/indexnow.mjs` tells Bing (which Copilot reads) and other IndexNow engines about new pages. Run it
  after a release that changed public pages, and bump `CONTENT_UPDATED` in `lib/seo.ts` in the same change.

Google ended FAQ rich results in May 2026 and says it ignores `llms.txt`. Both stay because they're cheap and other
assistants may read them, not because they move Google rankings.

## What the owner does

On 23 December 2026 the domain had no Google verification record in DNS, and searches for the game's name didn't
return the site. Start here, in this order:

1. **Google Search Console**: follow "Search Console" in `docs/analytics/OWNER-SETUP.md`, submit
   `https://playusvsus.com/sitemap.xml`, then use URL Inspection → Request indexing for `/`, `/play/couples`,
   `/play/best-friends`, `/play/most-likely-to` and `/play/this-or-that`.
2. **Bing Webmaster Tools** (bing.com/webmasters): "Import from Google Search Console".
3. **Links from other sites**: this decides more than anything on the page. List the game on itch.io (HTML/web game),
   Product Hunt and AlternativeTo; pitch it to blogs that publish "long-distance couple games" and "barkada games"
   lists; link the site from every social profile.
4. **Social profiles**: send the public profile links so they can be added to the structured data (`sameAs`).
5. After four weeks, open Search Console → Performance → Queries. Improve the pages that sit at positions 5 to 20
   before writing new ones.
