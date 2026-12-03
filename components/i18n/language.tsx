"use client";

import { Fragment, useCallback, useEffect, useSyncExternalStore } from "react";
import { isLanguage, LANGUAGES, translate, type Language, type Vars } from "@/lib/i18n";

const STORAGE_KEY = "uvu:language";
const listeners = new Set<() => void>();
// Also kept in memory so switching works where localStorage is blocked.
let chosen: Language | null = null;

function read(): Language {
  if (chosen) return chosen;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isLanguage(saved) ? saved : "en";
  } catch {
    return "en";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function setLanguage(language: Language) {
  chosen = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {}
  listeners.forEach((listener) => listener());
}

// shortcut: the server always renders English and the phone swaps after loading; use a cookie if that flash bothers people.
export const useLanguage = () => useSyncExternalStore(subscribe, read, () => "en" as const);

export function useT() {
  const language = useLanguage();
  return useCallback((text: string, vars?: Vars) => translate(language, text, vars), [language]);
}

/** Translated text for server components. `vars` may hold elements: "Hi {name}". */
export function T({ text, vars = {} }: { text: string; vars?: Record<string, React.ReactNode> }) {
  const t = useT();
  return t(text)
    .split(/\{(\w+)\}/g)
    .map((part, i) => <Fragment key={i}>{i % 2 === 0 ? part : (vars[part] ?? `{${part}}`)}</Fragment>);
}

// Drawn, not emoji: Windows shows flag emoji as two letters.
const FLAGS: Record<Language, React.ReactNode> = {
  en: (
    <>
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" strokeWidth="8" d="m0 0 60 40M60 0 0 40" />
      <path stroke="#C8102E" strokeWidth="3" d="m0 0 60 40M60 0 0 40" />
      <path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60" />
      <path stroke="#C8102E" strokeWidth="8" d="M30 0v40M0 20h60" />
    </>
  ),
  fil: (
    <>
      <path fill="#0038A8" d="M0 0h60v20H0z" />
      <path fill="#CE1126" d="M0 20h60v20H0z" />
      <path fill="#fff" d="M0 0 34.6 20 0 40z" />
      <circle cx="11.5" cy="20" r="4.5" fill="#FCD116" />
      <path stroke="#FCD116" strokeWidth="1.5" d="M11.5 12v16M3.5 20h16m-13.7-5.7 11.4 11.4m0-11.4L5.8 25.7" />
      <path fill="#FCD116" d="M3 5h4v4H3zM3 31h4v4H3zM27 18h4v4h-4z" />
    </>
  ),
};

function Flag({ language }: { language: Language }) {
  return (
    <svg aria-hidden viewBox="0 0 60 40" className="h-4 w-6 shrink-0 rounded-xs">
      {FLAGS[language]}
    </svg>
  );
}

/** The language setting: the current flag, opening to every language by flag and name. */
export function LanguageMenu() {
  const language = useLanguage();
  const t = useT();
  const current = LANGUAGES.find((l) => l.code === language)!;
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  // The tab title comes from server metadata (English); follow it as pages change and show it translated.
  useEffect(() => {
    let english = document.title;
    let shown = "";
    const apply = () => {
      if (document.title !== shown) english = document.title;
      shown = translate(language, english);
      if (document.title !== shown) document.title = shown;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = english;
    };
  }, [language]);

  return (
    <details className="relative">
      <summary className="focus-visible:ring-ring/60 flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-white/5 px-3 text-sm font-semibold focus-visible:ring-3 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <Flag language={language} />
        <span className="sr-only">{t("Language")}: </span>
        {current.name}
        <span aria-hidden>▾</span>
      </summary>
      <ul className="bg-card absolute right-0 z-20 mt-1 flex w-44 flex-col rounded-2xl p-1 shadow-lg shadow-black/40">
        {LANGUAGES.map((l) => (
          <li key={l.code}>
            <button
              type="button"
              lang={l.code}
              aria-pressed={l.code === language}
              onClick={(e) => {
                setLanguage(l.code);
                e.currentTarget.closest("details")?.removeAttribute("open");
              }}
              className="aria-pressed:bg-white/10 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-base font-semibold hover:bg-white/10"
            >
              <Flag language={l.code} />
              {l.name}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
