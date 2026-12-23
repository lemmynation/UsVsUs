import { readdirSync } from "node:fs";

// Tells Bing and the other IndexNow engines (Copilot and more read Bing's index) which pages to read again:
// `node scripts/indexnow.mjs`. Run it after a release that changed public pages, once it's live.
// The key isn't secret: it proves we control the site by being served from public/, in a file named after itself.
const key = readdirSync("public")
  .find((f) => /^[0-9a-f]{32}\.txt$/.test(f))
  .slice(0, -4);
const site = "https://playusvsus.com";

const sitemap = await fetch(`${site}/sitemap.xml`);
const urlList = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!sitemap.ok || urlList.length === 0) throw new Error(`No pages in the sitemap (${sitemap.status})`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(site).host, key, urlList }),
});
console.log(`${res.status} ${res.statusText}: ${urlList.length} pages`);
if (!res.ok) process.exitCode = 1;
