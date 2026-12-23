// Tells Bing and the other IndexNow engines (Copilot and more read Bing's index) which pages to read again:
// `node scripts/indexnow.mjs`. Run it after a release that changed public pages, once it's live.
// The key isn't secret: it only proves we control the site, by also being served from public/.
const KEY = "391abf6f2c3474ec8ce61d6f531aabd8";
const site = "https://playusvsus.com";

const sitemap = await fetch(`${site}/sitemap.xml`);
const urlList = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!sitemap.ok || urlList.length === 0) throw new Error(`No pages in the sitemap (${sitemap.status})`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(site).host, key: KEY, urlList }),
});
console.log(`${res.status} ${res.statusText}: ${urlList.length} pages`);
if (!res.ok) process.exitCode = 1;
