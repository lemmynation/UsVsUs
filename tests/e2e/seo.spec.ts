import { expect, test } from "@playwright/test";
import { closeExtraPhones } from "./helpers";

test.afterEach(closeExtraPhones);

test("search engines and AI assistants can read what the game is", async ({ page, request }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "");
  expect(ld["@graph"].map((n: { "@type": string }) => n["@type"])).toEqual(["WebSite", "WebApplication", "FAQPage"]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);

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
