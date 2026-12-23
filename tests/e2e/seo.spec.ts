import { expect, test } from "@playwright/test";
import { closeExtraPhones } from "./helpers";

test.afterEach(closeExtraPhones);

const SLUGS = [
  "couples",
  "long-distance",
  "best-friends",
  "most-likely-to",
  "this-or-that",
  "drawing-game",
  "barkada",
  "family",
  "christmas-party",
];

test("search engines and AI assistants can read what the game is", async ({ page, request }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "");
  expect(ld["@graph"].map((n: { "@type": string | string[] }) => n["@type"])).toEqual([
    "Organization",
    "WebSite",
    ["VideoGame", "WebApplication"],
    "FAQPage",
  ]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);

  const html = await (await request.get("/")).text();
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const slug of SLUGS) {
    expect(html).toContain(`href="/play/${slug}"`);
    expect(sitemap).toContain(`/play/${slug}</loc>`);
  }

  // The FAQ is on the page, not only in the structured data.
  await page.getByText("Is it free?").click();
  await expect(page.getByText("Yes, the games are free to play.")).toBeVisible();

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Sitemap: .+\/sitemap\.xml/);
  expect(robots).toContain("Disallow: /room/");

  const llms = await request.get("/llms.txt");
  expect(llms.headers()["content-type"]).toContain("text/plain");
  expect(await llms.text()).toContain("## FAQ");
});

test("campaign preview stays within a 320px phone viewport at its widest animation frame", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of ["/", "/play/christmas-party"]) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: "Allow analytics" })).toBeVisible();
    await expect(page.locator(".demo-stamp").first()).toBeAttached();
    const widths = await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSAnimation && animation.animationName === "stamp-pop") {
          animation.pause();
          animation.currentTime = 10;
        }
      }
      return [document.documentElement.clientWidth, document.documentElement.scrollWidth];
    });
    expect(widths).toEqual([320, 320]);
  }
});

test("landing pages are readable without JavaScript, and unknown ones are a real 404", async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const slug of SLUGS) {
    await page.goto(`/play/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: /Sample questions|Changes to watch out for/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Questions people ask" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/play/${slug}$`));
  }
  await context.close();
  expect((await request.get("/play/not-a-page")).status()).toBe(404);
});

test("a landing page starts the right room", async ({ page }) => {
  await page.goto("/play/best-friends");
  await page.getByRole("link", { name: /Start a game/ }).click();
  await expect(page).toHaveURL(/\/create\?game=quiz&mode=friends$/);
  await page.goto("/play/drawing-game");
  await page.getByRole("link", { name: /Start a game/ }).click();
  await expect(page).toHaveURL(/\/create\?game=chaos$/);
});
