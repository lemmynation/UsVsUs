"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { setSoundEnabled, soundEnabled, subscribeSound, unlockAudio } from "@/lib/sound";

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

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? "Sound on" : "Sound off"}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) unlockAudio();
      }}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/60 flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/5 px-3 text-sm font-semibold focus-visible:ring-3 focus-visible:outline-none"
    >
      {on ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
      Sound
    </button>
  );
}
