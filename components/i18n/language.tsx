"use client";

import { Fragment, useCallback, useEffect, useSyncExternalStore } from "react";
import { isLanguage, isLoaded, LANGUAGES, loadLanguage, translate, type Language, type Vars } from "@/lib/i18n";

const STORAGE_KEY = "uvu:language";
const listeners = new Set<() => void>();
// Also kept in memory so switching works where localStorage is blocked.
let chosen: Language | null = null;

function saved(): Language {
  if (chosen) return chosen;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLanguage(stored) ? stored : "en";
  } catch {
    return "en";
  }
}

// English until the saved language's dictionary has downloaded.
function read(): Language {
  const language = saved();
  return isLoaded(language) ? language : "en";
}

const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  const language = saved();
  if (!isLoaded(language)) loadLanguage(language).then(notify, () => {}); // offline: stay in English
  return () => void listeners.delete(listener);
}

// Keeps the current language on screen until the new one has downloaded.
function setLanguage(language: Language) {
  loadLanguage(language).then(
    () => {
      chosen = language;
      try {
        localStorage.setItem(STORAGE_KEY, language);
      } catch {}
      notify();
    },
    () => {}, // shortcut: a failed download just leaves the language as it was; tap again to retry
  );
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

/** Points of a five-pointed star centred on (cx, cy). */
const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? r * 0.382 : r;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");

const philippines = (
  <>
    <path fill="#0038A8" d="M0 0h60v20H0z" />
    <path fill="#CE1126" d="M0 20h60v20H0z" />
    <path fill="#fff" d="M0 0 34.6 20 0 40z" />
    <circle cx="11.5" cy="20" r="4.5" fill="#FCD116" />
    <path stroke="#FCD116" strokeWidth="1.5" d="M11.5 12v16M3.5 20h16m-13.7-5.7 11.4 11.4m0-11.4L5.8 25.7" />
    <path fill="#FCD116" d="M3 5h4v4H3zM3 31h4v4H3zM27 18h4v4h-4z" />
  </>
);

// Drawn, not emoji: Windows shows flag emoji as two letters. Simplified to read at 24×16.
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
  fil: philippines,
  ceb: philippines,
  es: (
    <>
      <path fill="#AA151B" d="M0 0h60v40H0z" />
      <path fill="#F1BF00" d="M0 10h60v20H0z" />
    </>
  ),
  id: (
    <>
      <path fill="#fff" d="M0 0h60v40H0z" />
      <path fill="#CE1126" d="M0 0h60v20H0z" />
    </>
  ),
  vi: (
    <>
      <path fill="#DA251D" d="M0 0h60v40H0z" />
      <polygon fill="#FFFF00" points={star(30, 21, 12)} />
    </>
  ),
  ja: (
    <>
      <path fill="#fff" d="M0 0h60v40H0z" />
      <circle cx="30" cy="20" r="12" fill="#BC002D" />
    </>
  ),
  zh: (
    <>
      <path fill="#EE1C25" d="M0 0h60v40H0z" />
      <polygon fill="#FFFF00" points={star(10, 10, 6)} />
      <polygon fill="#FFFF00" points={star(20, 4, 2)} />
      <polygon fill="#FFFF00" points={star(24, 8, 2)} />
      <polygon fill="#FFFF00" points={star(24, 14, 2)} />
      <polygon fill="#FFFF00" points={star(20, 18, 2)} />
    </>
  ),
  ko: (
    <>
      <path fill="#fff" d="M0 0h60v40H0z" />
      <path fill="#CD2E3A" d="M20 20a10 10 0 0 1 20 0z" />
      <path fill="#0047A0" d="M20 20a10 10 0 0 0 20 0z" />
      <path stroke="#000" strokeWidth="2" d="m7 9 6-4m-5 6 6-4m33-2 6 4m-7-2 6 4M7 31l6 4m-5-6 6 4m33 2 6-4m-7 2 6-4" />
    </>
  ),
  th: (
    <>
      <path fill="#A51931" d="M0 0h60v40H0z" />
      <path fill="#F4F5F8" d="M0 6.67h60v26.66H0z" />
      <path fill="#2D2A4A" d="M0 13.33h60v13.34H0z" />
    </>
  ),
  hi: (
    <>
      <path fill="#FF9933" d="M0 0h60v13.33H0z" />
      <path fill="#fff" d="M0 13.33h60v13.34H0z" />
      <path fill="#138808" d="M0 26.67h60V40H0z" />
      <circle cx="30" cy="20" r="5" fill="none" stroke="#000080" strokeWidth="1.5" />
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
      <ul className="bg-card absolute right-0 z-20 mt-1 flex max-h-[70vh] w-56 flex-col overflow-y-auto rounded-2xl p-1 shadow-lg shadow-black/40">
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
