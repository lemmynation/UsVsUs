/**
 * UI translation. The English sentence is the key, so an untranslated string
 * simply stays English. Add a language here once its dictionary is complete.
 */
import filContent from "@/content/i18n/fil.json";
import { fil } from "./fil";

export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "fil", name: "Filipino" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];

// Free questions and cards are keyed by their English text too; UI wording wins on a clash.
// shortcut: paid pack questions stay English, since shipping their keys would publish them; translate those server-side.
export const DICTIONARIES: Record<Exclude<Language, "en">, Record<string, string>> = {
  fil: { ...filContent, ...fil },
};

export const isLanguage = (value: unknown): value is Language => LANGUAGES.some((l) => l.code === value);

export type Vars = Record<string, string | number>;

export type Translate = (text: string, vars?: Vars) => string;

/** Marks a string for translation where it's picked now and translated later. */
export const msg = (text: string) => text;

export function translate(language: Language, text: string, vars: Vars = {}): string {
  const found = language === "en" ? text : (DICTIONARIES[language][text] ?? text);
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
