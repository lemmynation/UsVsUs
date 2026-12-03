"use client";

import { Settings } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { useAudioUnlock } from "@/components/game/sound-toggle";
import { useT } from "@/components/i18n/language";
import { applyFxPref, fxPref, setFxPref, subscribeFxPref, type FxPref } from "@/lib/fx-pref";
import { play, setSoundEnabled, soundEnabled, subscribeSound, unlockAudio } from "@/lib/sound";

const EFFECTS: { value: FxPref; label: string }[] = [
  { value: "full", label: "Full" },
  { value: "simple", label: "Simple" },
  { value: "off", label: "Off" },
];

/** Sound and animation controls, remembered on this phone. Sits next to the language menu on every page. */
export function SettingsMenu() {
  const t = useT();
  const sound = useSyncExternalStore(subscribeSound, soundEnabled, () => false);
  const effects = useSyncExternalStore(subscribeFxPref, fxPref, () => "full" as FxPref);
  useAudioUnlock();
  useEffect(() => applyFxPref(), []);

  function setSound(on: boolean) {
    setSoundEnabled(on);
    if (on) {
      unlockAudio();
      play("join"); // so the player hears what they just turned on
    }
  }

  return (
    <details className="relative">
      <summary
        title={t("Settings")}
        className="focus-visible:ring-ring/60 flex size-11 cursor-pointer list-none items-center justify-center rounded-full bg-white/5 focus-visible:ring-3 focus-visible:outline-none [&::-webkit-details-marker]:hidden"
      >
        <Settings aria-hidden className="size-5" />
        <span className="sr-only">{t("Settings")}</span>
      </summary>
      <div className="bg-card absolute right-0 z-20 mt-1 flex w-64 flex-col gap-4 rounded-2xl p-4 shadow-lg shadow-black/40">
        <Choice
          label={t("Sound")}
          options={[
            { value: true, label: t("On") },
            { value: false, label: t("Off") },
          ]}
          current={sound}
          onPick={setSound}
        />
        <Choice
          label={t("Effects")}
          hint={t("Simple skips the 3D. Off stops all animation.")}
          options={EFFECTS.map((e) => ({ value: e.value, label: t(e.label) }))}
          current={effects}
          onPick={setFxPref}
        />
      </div>
    </details>
  );
}

function Choice<V extends string | boolean>({
  label,
  hint,
  options,
  current,
  onPick,
}: {
  label: string;
  hint?: string;
  options: { value: V; label: string }[];
  current: V;
  onPick: (value: V) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex gap-1 rounded-full bg-white/5 p-1">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === current}
            onClick={() => onPick(o.value)}
            className="aria-pressed:bg-mode-gradient focus-visible:ring-ring/60 min-h-11 flex-1 rounded-full px-2 text-sm font-semibold hover:bg-white/10 focus-visible:ring-3 focus-visible:outline-none aria-pressed:text-[oklch(0.18_0.04_300)]"
          >
            {o.label}
          </button>
        ))}
      </div>
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}
