import { expect, test, type Page } from "@playwright/test";
import fil from "../../content/i18n/fil.json";
import { fil as filipinoUI } from "../../lib/i18n/fil";
import { closeExtraPhones, expectAccessible, expectPhoneFriendly, newPlayer } from "./helpers";

test.afterEach(closeExtraPhones);

async function pickLanguage(page: Page, name: string) {
  await page.locator("summary", { hasText: /^(Language|Wika|言語|भाषा): / }).click();
  await page.getByRole("button", { name }).click();
}

test("@layout the language menu switches the page, survives a reload and switches back", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Start a game/ })).toBeVisible();

  await pickLanguage(page, "Filipino");
  await expect(page.getByRole("link", { name: /Magsimula ng laro/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fil");
  await expectPhoneFriendly(page);
  await expectAccessible(page);

  await page.reload();
  await expect(page.getByRole("link", { name: /Magsimula ng laro/ })).toBeVisible();
  await page.goto("/create?mode=couple");
  await expect(page.getByLabel("Nickname mo")).toBeVisible();

  await pickLanguage(page, "English");
  await expect(page.getByLabel("Your nickname")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("@layout the longer language list fits on a phone, and non-Latin scripts switch the page", async ({ page }) => {
  await page.goto("/");
  await page.locator("summary", { hasText: /^Language: / }).click();
  await expect(page.getByRole("button", { name: "हिन्दी" })).toBeVisible();
  await expectPhoneFriendly(page);
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page.getByRole("link", { name: /गेम शुरू करें/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");

  await pickLanguage(page, "日本語");
  await expect(page.getByRole("link", { name: /ゲームをはじめる/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expectAccessible(page);
});

test("two phones in different languages play the same question and reveal", async ({ browser }) => {
  const host = await newPlayer(browser);
  await host.goto("/create?mode=couple");
  await pickLanguage(host, "Filipino");
  await host.getByLabel("Nickname mo").fill("Lem");
  await host.getByRole("button", { name: "Gumawa ng room: Magkasintahan" }).click();
  await expect(host).toHaveURL(/\/room\//);
  const code = (await host.getByTestId("join-code").textContent())!.trim();

  const guest = await newPlayer(browser);
  await guest.goto(`/join/${code}`);
  await guest.getByLabel("Your nickname").fill("Ana");
  await guest.getByRole("button", { name: "Join room" }).click();
  await expect(guest).toHaveURL(/\/room\//);

  await host.getByRole("button", { name: "Simulan ang laro" }).click();
  await host.getByRole("button", { name: "Simulan ang round" }).click();

  const answers = (page: Page, group: string) => page.getByRole("group", { name: group }).getByRole("button");
  await expect(answers(host, "Mga sagot").first()).toBeVisible();
  await expect(answers(guest, "Answers").first()).toBeVisible();

  // Same options in the same order, each phone in its own language.
  const english = await answers(guest, "Answers").allTextContents();
  const filipino = await answers(host, "Mga sagot").allTextContents();
  expect(filipino).toHaveLength(english.length);
  // UI labels take precedence when the same English key appears in both dictionaries.
  const translations: Record<string, string> = { ...fil, ...filipinoUI };
  english.forEach((text, i) => {
    expect(translations[text], `no translation for option "${text}"`).toBeDefined();
    expect(filipino[i]).toBe(translations[text]);
  });

  await answers(host, "Mga sagot").first().click();
  await answers(guest, "Answers").first().click();
  await expect(guest.getByRole("list", { name: "Answers" })).toBeVisible();
  await expect(host.getByRole("list", { name: "Mga sagot" })).toBeVisible();
  await expectPhoneFriendly(host);
  await expectAccessible(host);
  // The entry animation may extend beyond the phone, but the settled text must fit.
  const badges = host.locator(".stamp-in, .stamp-in-soft");
  await expect(badges.first()).toBeVisible();
  const fit = await badges.evaluateAll((elements) =>
    elements.every((element) => {
      const { left, right } = element.getBoundingClientRect();
      return left >= 0 && right <= window.innerWidth;
    }),
  );
  expect(fit).toBe(true);
});

test("@layout Terms and Privacy are linked from home and readable on a phone", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms of Use" })).toBeVisible();
  await expect(page.getByText(/at least 13/)).toBeVisible();
  await expect(page.getByText(/Us vs. Us is free to play/)).toBeVisible();
  await expect(page.getByRole("link", { name: "refunds and payment questions" })).toHaveAttribute("href", "/refund");
  await expect(page.getByText(/Nothing here limits your legal rights/)).toBeVisible();
  await expectPhoneFriendly(page);
  await expectAccessible(page);

  await page.getByRole("link", { name: "Privacy", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your rights and how to reach us" })).toBeVisible();
  await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
  await expectPhoneFriendly(page);
  await expectAccessible(page);
});
