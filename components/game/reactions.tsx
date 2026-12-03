"use client";

import { msg } from "@/lib/i18n";
import { useT } from "@/components/i18n/language";
import { createContext, useContext } from "react";
import type { FloatingReaction } from "@/hooks/use-room";
import { REACTIONS, type LiveEmoji, type Reaction } from "@/lib/realtime/channel";
import { cn } from "@/lib/utils";

/** Lets any game screen show the reaction bar without threading props through every step. */
export const ReactionsContext = createContext<((emoji: LiveEmoji) => void) | null>(null);

const LABELS: Record<Reaction, string> = {
  "😂": msg("Laugh"),
  "🔥": msg("Fire"),
  "😳": msg("Shocked"),
  "💀": msg("Dead"),
  "😍": msg("Love it"),
  "👏": msg("Clap"),
};

/** Tap to send an anonymous emoji that floats up on everyone's phone. */
export function ReactionBar({ className }: { className?: string }) {
  const send = useContext(ReactionsContext);
  const t = useT();
  if (!send) return null;
  return (
    <div role="group" aria-label={t("React")} className={cn("flex justify-between gap-1", className)}>
      {REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          aria-label={t("React: {label}", { label: t(LABELS[emoji]) })}
          onClick={() => send(emoji)}
          className="bg-card hover:bg-muted focus-visible:ring-ring/50 flex size-12 items-center justify-center rounded-full text-2xl transition-transform outline-none focus-visible:ring-3 active:scale-90"
        >
          <span aria-hidden>{emoji}</span>
        </button>
      ))}
    </div>
  );
}

/** Reactions from everyone in the room, rising from the bottom of the screen. */
export function FloatingReactions({ items }: { items: FloatingReaction[] }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {items.map((r) => (
        <span key={r.id} className="float-reaction absolute bottom-6 text-4xl" style={{ left: `${r.left}%` }}>
          {r.emoji}
        </span>
      ))}
    </div>
  );
}
