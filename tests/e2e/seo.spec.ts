import { expect, test } from "@playwright/test";
import { closeExtraPhones } from "./helpers";

test.afterEach(closeExtraPhones);

test("search engines and AI assistants can read what the game is", async ({ page, request }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "");
  expect(ld["@graph"].map((n: { "@type": string }) => n["@type"])).toEqual(["WebSite", "WebApplication", "FAQPage"]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);

  const html = await (await request.get("/")).text();
  for (const slug of ["couples", "barkada", "family", "christmas-party"]) {
    expect(html).toContain(`href="/play/${slug}"`);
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
