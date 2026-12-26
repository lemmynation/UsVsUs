import { expect, test } from "@playwright/test";

test("small phones keep the room link in view after a practice answer @layout", async ({ page }) => {
  for (const [slug, choice, mode] of [
    ["couples", "Eat it", "couple"],
    ["barkada", "Beach", "circle"],
  ]) {
    await page.goto("/play/" + slug);
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole("button", { name: new RegExp(choice) }).click();
    await expect(page.getByText(/Only the question is shared/)).toBeVisible();
    const host = page.getByRole("link", { name: /Start a game/ });
    await expect(host).toHaveAttribute("href", "/create?game=quiz&mode=" + mode);
    await expect(host).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Share the question" })).toBeInViewport({ ratio: 1 });
  }
});

test("couples share a question without revealing the choice @layout", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.goto("/play/couples?utm_content=private#never-include");
  for (const name of [/Eat it/, /Offer it/]) {
    const pick = page.getByRole("button", { name });
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("textbox", { name: "Copy challenge" })).toHaveCount(0);
    await page.getByRole("button", { name: "Share the question" }).click();
    await expect(page.getByRole("textbox", { name: "Copy challenge" })).toHaveValue(
      "Last slice of pizza. Would I eat it or offer it to you? Guess before I tell you. https://playusvsus.com/play/couples?utm_source=invite&utm_medium=share&utm_campaign=first_pick",
    );
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole("link", { name: /Start a game/ }).click();
  await expect(page.getByRole("button", { name: "Create Couple room" })).toBeVisible();
});
test("private first pick and optional copy @layout", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.goto("/play/barkada?utm_content=private");
  await page.getByRole("button", { name: /Beach/ }).click();
  await page.getByRole("button", { name: "Share the question" }).click();
  await expect(page.getByRole("textbox", { name: "Copy challenge" })).toHaveValue(
    "Beach or mountains? Guess my pick before I tell you. https://playusvsus.com/play/barkada?utm_source=invite&utm_medium=share&utm_campaign=first_pick",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole("link", { name: /Start a game/ }).click();
  await expect(page).toHaveURL(/create/);
});

test("practice waits for hydration but hosting stays linked", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/play/this-or-that");
  await expect(page.getByRole("button", { name: /Beach/ })).toBeDisabled();
  await expect(page.getByRole("link", { name: /Start a game/ })).toHaveAttribute("href", /create/);
  await page.close();
});
