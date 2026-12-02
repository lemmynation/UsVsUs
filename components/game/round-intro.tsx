"use client";

import { useT } from "@/components/i18n/language";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { GAME_TYPE_META, roundRules } from "@/lib/game/presentation";
import { findPack } from "@/lib/premium/catalog";
import { play } from "@/lib/sound";
import type { GameScreenProps } from "./types";
import { VersusClash } from "./versus-clash";

/** The round starts by itself after this long (the host can start it sooner). */
export const AUTO_START_MS = 6000;

/** Milliseconds until the round starts itself, from how long it's been on screen. Same on every phone. */
export const autoStartIn = (phaseAgeMs: number) => Math.max(0, AUTO_START_MS - phaseAgeMs);

/** Whole seconds left, counting down while the intro is up. */
function useSecondsLeft(ms: number): number {
  const [left, setLeft] = useState(Math.ceil(ms / 1000));
  useEffect(() => {
    const end = Date.now() + ms;
    const timer = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [ms]);
  return left;
}

/**
 * S06: round title, one-line rules — then it starts on its own, so the host doesn't have to
 * tap between every round. Only the host's phone moves the game on; a stale move (the host
 * tapped, or another phone got there first) is ignored by the server.
 */
export function RoundIntro(props: GameScreenProps) {
  const t = useT();
  const { view, act, pending } = props;
  const { game, room, me } = view;
  const meta = GAME_TYPE_META[game.gameType];
  const pack = game.packSlug ? findPack(game.packSlug) : undefined;
  const startIn = autoStartIn(game.phaseAgeMs);
  const left = useSecondsLeft(startIn);
  const fired = useRef(false);
  const advance = () => act("advance", `/api/rooms/${room.id}/advance`, { stateVersion: game.stateVersion });

  useEffect(() => play("start"), []);
  useEffect(() => {
    if (left > 0 || !me.isHost || fired.current || pending !== null) return;
    fired.current = true;
    void advance();
    // advance only changes with the room; the guard above makes this fire once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, me.isHost, pending]);

  const total = Math.ceil(AUTO_START_MS / 1000);
  return (
    <>
      <section className="animate-in fade-in zoom-in-95 flex flex-1 flex-col items-center justify-center gap-4 text-center duration-500">
        {pack && (
          <span className="bg-mode-gradient rounded-full px-3 py-1 text-sm font-bold text-[oklch(0.18_0.04_300)]">
            {pack.emoji} {pack.name}
          </span>
        )}
        <p className="text-muted-foreground text-lg font-semibold">
          {t("Round {round} of {total}", { round: game.roundIndex + 1, total: game.roundCount })}
        </p>
        <VersusClash view={view} />
        <span aria-hidden className="text-7xl">
          {meta.emoji}
        </span>
        <h1 className="font-heading text-mode-gradient text-5xl font-extrabold">{meta.title}</h1>
        <p className="max-w-xs text-lg">{roundRules(game.gameType, room.mode, t)}</p>
        <p className="text-muted-foreground text-base">{t("{count} questions", { count: game.questionCount })}</p>
      </section>

      <div className="flex flex-col items-center gap-3">
        <div
          className="flex items-center gap-3"
          role="timer"
          aria-label={t("Starting in {count} seconds", { count: left })}
        >
          <CountdownRing fraction={left / total} />
          <span className="text-lg font-semibold tabular-nums" aria-hidden>
            {left > 0 ? t("Starting in {count}…", { count: left }) : t("Here we go!")}
          </span>
        </div>
        {me.isHost && (
          <Button size="lg" className="w-full" disabled={pending !== null} onClick={() => void advance()}>
            {pending === "advance" ? t("One sec…") : t("Start round")}
          </Button>
        )}
      </div>
    </>
  );
}

/** A ring that empties as the countdown runs. Static with reduced motion (global CSS rule). */
export function CountdownRing({ fraction, size = 40 }: { fraction: number; size?: number }) {
  const r = size / 2 - 4;
  const circumference = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={5} className="stroke-white/15" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={5}
        strokeLinecap="round"
        className="stroke-(--us-yellow) transition-[stroke-dashoffset] duration-200"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, fraction)))}
      />
    </svg>
  );
}
