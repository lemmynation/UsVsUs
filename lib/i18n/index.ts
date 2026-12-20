/**
 * UI translation. The English sentence is the key, so an untranslated string
 * simply stays English. Add a language here once its dictionary is complete.
 */
export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "fil", name: "Filipino" },
  { code: "es", name: "Español" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "ceb", name: "Cebuano" },
  { code: "ja", name: "日本語" },
  { code: "zh", name: "中文（简体）" },
  { code: "ko", name: "한국어" },
  { code: "th", name: "ไทย" },
  { code: "hi", name: "हिन्दी" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];

type Dictionary = Record<string, string>;

// Free questions and cards are keyed by their English text too; UI wording wins on a clash.
// Loaded on demand, so a phone downloads only its own language.
// shortcut: paid pack questions stay English, since shipping their keys would publish them; translate those server-side.
// Dispatch only to static imports. A new language must also have a case here.
async function fetchDictionary(language: Exclude<Language, "en">): Promise<Dictionary> {
  switch (language) {
    case "fil":
      return { ...(await import("@/content/i18n/fil.json")).default, ...(await import("./fil")).fil };
    case "es":
      return { ...(await import("@/content/i18n/es.json")).default, ...(await import("./es")).es };
    case "id":
      return { ...(await import("@/content/i18n/id.json")).default, ...(await import("./id")).id };
    case "vi":
      return { ...(await import("@/content/i18n/vi.json")).default, ...(await import("./vi")).vi };
    case "ceb":
      return { ...(await import("@/content/i18n/ceb.json")).default, ...(await import("./ceb")).ceb };
    case "ja":
      return { ...(await import("@/content/i18n/ja.json")).default, ...(await import("./ja")).ja };
    case "zh":
      return { ...(await import("@/content/i18n/zh.json")).default, ...(await import("./zh")).zh };
    case "ko":
      return { ...(await import("@/content/i18n/ko.json")).default, ...(await import("./ko")).ko };
    case "th":
      return { ...(await import("@/content/i18n/th.json")).default, ...(await import("./th")).th };
    case "hi":
      return { ...(await import("@/content/i18n/hi.json")).default, ...(await import("./hi")).hi };
  }
}

const loaded: Partial<Record<Language, Dictionary>> = {};
const loading: Partial<Record<Language, Promise<Dictionary>>> = {};

export const isLoaded = (language: Language) => language === "en" || Object.hasOwn(loaded, language);

/** Fetches a language's dictionary once; translate() falls back to English until it's here. */
export function loadLanguage(language: Language): Promise<Dictionary> {
  if (language === "en" || !isLanguage(language)) return Promise.resolve({});
  loading[language] ??= fetchDictionary(language).then(
    (dictionary) => (loaded[language] = dictionary),
    (error: unknown) => {
      delete loading[language]; // let a later switch try again (flaky network)
      throw error;
    },
  );
  return loading[language];
}

export const isLanguage = (value: unknown): value is Language => LANGUAGES.some((l) => l.code === value);

export type Vars = Record<string, string | number>;

export type Translate = (text: string, vars?: Vars) => string;

/** Marks a string for translation where it's picked now and translated later. */
export const msg = (text: string) => text;

export function translate(language: Language, text: string, vars: Vars = {}): string {
  const found = language === "en" ? text : (loaded[language]?.[text] ?? text);
  return found.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/** The server fills "{name}" before the phone sees a question, so put it back to find the translation. */
export function translatePrompt(prompt: string, nicknames: string[], t: Translate): string {
  for (const name of nicknames) {
    if (!name || !prompt.includes(name)) continue;
    // A short nickname also turns up inside ordinary words, so try each place on its own too.
    const templates = [prompt.replaceAll(name, "{name}")];
    for (let at = prompt.indexOf(name); at >= 0; at = prompt.indexOf(name, at + 1))
      templates.push(`${prompt.slice(0, at)}{name}${prompt.slice(at + name.length)}`);
    for (const template of templates) {
      const found = t(template);
      if (found !== template) return found.replaceAll("{name}", name);
    }
  }
  return t(prompt);
}

/** The default for pure helpers, so server code and tests read as before. */
export const english: Translate = (text, vars) => translate("en", text, vars);
