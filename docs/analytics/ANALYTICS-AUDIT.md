# UsVsUs analytics audit

Baseline `1976eee`, inspected 6 December 2026 (Asia/Manila). The production observations below describe the existing deployment. The feature branch requires a separate release.

| Surface | Baseline finding | Consequence |
| --- | --- | --- |
| Architecture | Next.js 16 App Router on Vercel, per-device membership cookie, Supabase store and memory test adapter. | The host-only mutation handlers already know when a game starts or finishes. |
| GA4 / GTM | No tag, GTM container, GA dependency or measurement-ID variable found in tracked app code or local environment configuration. | No GA property or live delivery verified. |
| Vercel | Speed Insights with room/join path masking. No Vercel Web Analytics package. | Performance data cannot supply visitors or campaign conversions. |
| Gameplay | First-party events for creation, new membership, quiz and Mutation Machine starts/completions, sharing, replay and premium demand. Admin metrics already exist. | Preserve these counts. Game sessions and chain matches distinguish rematches in a single room. |
| Identity | Server derives a separate anonymous analytics identifier from the random session cookie. | Can reconcile repeated room creators within retained history. Browser changes break continuity. |
| Attribution | Campaign tags on landing, teams and invite surfaces, three fields in a 30-day first-touch cookie, with arbitrary cleaned strings and no consent gate. Direct entry to other screens can miss credit. | Six approved fields, separate session touch and consent required. |
| Privacy | Public notice and fixed data retention, with no optional analytics preference. | Add reversible consent and a privacy-signal override before optional measurement. |
| Environment | App URL, store, payment and gameplay flags exist. | Isolate marketing debug configuration from production. |
| SEO | Production sitemap and robots returned 200. Sitemap contains eight public URLs. Home and all five requested landing pages returned 200 and production canonicals plus OG image metadata. Room prefix disallowed, invite template has noindex. Room template lacked explicit noindex. | Add room metadata. Index status and ownership require Search Console. |
| Marketing automation | Campaign manifests, a packaging script, platform links and tracker CSV exist in marketing/. The legacy posting guide includes preview-domain URLs. Separate UsVsUs Marketing Automation repo contains the Apps Script implementation (26d3360). Its sync verifies formulas; there is no GA Data API import. Exact-name search did not locate the live sheet in connected Drive. | Supply a contract for the existing tracker and reuse its campaign rows. |


## Production search checks

A read-only Chromium phone viewport check covered all eight URLs in the production sitemap. Each page rendered a heading, description, canonical and Open Graph image. At the widest stamp animation frame, the home and occasion preview expanded a 320 CSS-pixel viewport to 351 pixels of scrollable width. The branch clips that decorative overflow within the preview and adds a fixed-width browser regression check. The teams and legal pages measured 320 pixels. All 11 distinct linked same-origin destinations and preview images checked returned successful HTTP responses. The four occasion pages are discoverable in the sitemap. Sampled public HTML on home, teams and the four occasion pages contained no anchor pointing to another /play/ landing page, so discovery there relies on the sitemap and inbound links. The supplied Christmas campaign URL declared the untagged occasion page as canonical. No GA4 or GTM resource appeared in the sampled loads. These observations cover the sampled pages and one mobile engine.

The production robots file references the canonical sitemap and excludes /room/, /admin/, /api/ and /dev/. The invite template responded with noindex,nofollow on a synthetic unavailable invitation. An invalid room path returned 200 without an explicit robots meta on the pre-release production deployment. The branch adds noindex,nofollow to the room template. A robots disallow can keep a crawler from seeing the meta directive, and neither is a substitute for the existing membership checks.

The apex DNS TXT lookup returned no data from the test resolver. Other verification methods and existing property ownership are possible. Actual indexing, Google's canonical selection and mobile field performance require owner access. See [the owner setup and release guide](OWNER-SETUP.md).
