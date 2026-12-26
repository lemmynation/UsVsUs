"use client";
import { useState, useSyncExternalStore } from "react";
import { useLanguage } from "@/components/i18n/language";
import { HeroDemo } from "./hero-demo";

// The static page can paint before React attaches its click handlers.
const subscribe = () => () => {};
const ready = () => true;
const pending = () => false;

export function FirstPick({ slug }: { slug: string }) {
  const language = useLanguage();
  const interactive = useSyncExternalStore(subscribe, ready, pending);
  const [pick, setPick] = useState<number | null>(null);
  const [fallback, setFallback] = useState("");
  const [copied, setCopied] = useState(false);
  const pair = slug === "couples";
  if (!["en", "fil"].includes(language) || !(pair || ["this-or-that", "barkada"].includes(slug))) return <HeroDemo />;
  const ph = language === "fil";
  const labels = pair
    ? ph
      ? ["Kakainin ko", "Ibibigay ko"]
      : ["Eat it", "Offer it"]
    : ph
      ? ["Dagat", "Bundok"]
      : ["Beach", "Mountains"];
  const question = pair
    ? ph
      ? "Huling piraso ng pizza. Anong gagawin mo?"
      : "One slice of pizza left. Your move?"
    : ph
      ? "Saan mo gustong pumunta?"
      : "Your next trip. Where are you going?";
  async function challenge() {
    const url = "https://playusvsus.com/play/" + slug + "?utm_source=invite&utm_medium=share&utm_campaign=first_pick";
    const text = pair
      ? ph
        ? "Huling piraso ng pizza. Kakainin ko o ibibigay ko sa iyo? Hulaan mo!"
        : "Last slice of pizza. Would I eat it or offer it to you? Guess before I tell you."
      : ph
        ? "Dagat o bundok? Hulaan mo ang pinili ko!"
        : "Beach or mountains? Guess my pick before I tell you.";
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
      await navigator.clipboard.writeText(text + " " + url);
      setCopied(true);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setFallback(text + " " + url);
    }
  }
  return (
    <div className="w-full rounded-3xl border-2 border-current p-4 text-center">
      <p className="text-xs font-bold tracking-widest uppercase">{ph ? "Subukan muna" : "Practice question"}</p>
      <p className="font-heading my-3 text-xl font-bold">{question}</p>
      <div className="flex gap-3">
        {labels.map((label, i) => (
          <button
            type="button"
            key={i}
            disabled={!interactive}
            aria-pressed={pick === i}
            className="flex-1 rounded-2xl border-2 p-3 font-bold disabled:opacity-50 aria-pressed:bg-(--us-yellow) aria-pressed:text-(--us-ink)"
            onClick={() => {
              setPick(i);
              setCopied(false);
              setFallback("");
            }}
          >
            {pair ? (i ? "💝" : "🍕") : i ? "⛰️" : "🏝️"} {label}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-3 text-sm">
        {!interactive
          ? ph
            ? "Sandali lang…"
            : "Getting ready…"
          : pick === null
            ? ph
              ? "Pumili ng isa."
              : "Tap one to try it."
            : pair
              ? ph
                ? "Pahulaan sa partner mo! Tanong lang ang ibabahagi. Gumawa ng room para maglaro kayong dalawa."
                : "Let your partner guess in chat. Only the question is shared. Start a game to get a room for two."
              : ph
                ? "Sino ang makahuhula? Lihim ang sagot mo."
                : "Who could guess that? Your choice stays private."}
      </div>
      {pick !== null && (
        <button type="button" className="mt-2 min-h-11 font-bold underline" onClick={challenge}>
          {copied ? (ph ? "Nakopya na" : "Challenge copied") : ph ? "Ibahagi ang tanong" : "Share the question"}
        </button>
      )}
      {fallback && (
        <textarea
          aria-label={ph ? "Kopyahin" : "Copy challenge"}
          className="w-full"
          readOnly
          value={fallback}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
