"use client";

import { useT } from "@/components/i18n/language";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { play, setSoundEnabled, soundEnabled, subscribeSound, unlockAudio } from "@/lib/sound";

/** Browsers only allow sound after a tap: wake the audio up on the player's taps in the room. */
export function useAudioUnlock() {
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { capture: true });
    window.addEventListener("keydown", unlock, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, []);
}

/** Sound on/off for the game cues. Off by default; remembered on this phone. */
export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundEnabled, () => false);
  const t = useT();

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={t("Sound")}
      title={on ? t("Sound on") : t("Sound off")}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) unlockAudio();
      }}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/60 flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/5 px-3 text-sm font-semibold focus-visible:ring-3 focus-visible:outline-none"
    >
      {on ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
      {t("Sound")}
    </button>
  );
}

const ASKED_KEY = "uvu:sound-asked";

function shouldAsk(): boolean {
  try {
    return !soundEnabled() && !window.localStorage.getItem(ASKED_KEY);
  } catch {
    return false; // storage blocked: we couldn't remember the answer, so don't keep asking
  }
}

/** Asks once per phone whether to turn sound on: it's off by default, so most players never find it. */
export function SoundPrompt() {
  const t = useT();
  const ask = useSyncExternalStore(subscribeSound, shouldAsk, () => false);
  const [dismissed, setDismissed] = useState(false);
  if (!ask || dismissed) return null;

  const answer = (on: boolean) => {
    try {
      window.localStorage.setItem(ASKED_KEY, "1");
    } catch {}
    setDismissed(true);
    if (on) {
      setSoundEnabled(true);
      unlockAudio();
      play("join"); // so they hear it worked
    }
  };

  return (
    <section aria-label={t("Sound")} className="bg-card flex flex-col gap-3 rounded-2xl p-4">
      <p className="text-base font-semibold">
        <span aria-hidden>🔊 </span>
        {t("Turn on sound for drumrolls and cheers?")}
      </p>
      <div className="flex gap-2">
        <Button className="flex-1" onClick={() => answer(true)}>
          {t("Turn on")}
        </Button>
        <Button variant="ghost" className="flex-1" onClick={() => answer(false)}>
          {t("No thanks")}
        </Button>
      </div>
    </section>
  );
}
