"use client";

import { useT } from "@/components/i18n/language";
import { translatePrompt } from "@/lib/i18n";
import { Check } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { PlayerAvatar } from "@/components/room/player-avatar";
import { Button } from "@/components/ui/button";
import { isTwoPlayer } from "@/lib/game/engines";
import { play } from "@/lib/sound";
import { NUDGE } from "@/lib/realtime/channel";
import { ReactionsContext } from "./reactions";
import { FirstGameTip } from "./first-game-tip";
import { cn } from "@/lib/utils";
import type { PlayerAnswer, QuestionOption } from "@/types/game";
import { playerNames } from "./names";
import { QuestionProgress } from "./question-progress";
import type { GameScreenProps } from "./types";

/** S07 question + S08 "locked in" waiting state, for every game type. */
export function QuestionScreen({ view, act, pending }: GameScreenProps) {
  const { room, game, me, players } = view;
  const t = useT();
  const { nicknameOf, labelOf, partnerOf } = playerNames(view, t);
  // This or That in 2-player modes is two taps: your pick, then your guess of your partner's.
  const [ownPick, setOwnPick] = useState<string | null>(null);
  const [sending, setSending] = useState<PlayerAnswer | null>(null);
  const question = game.question;
  if (!question) return null;
  // Who's More Likely options are nicknames: never translate those.
  const optionText = (label: string) => (game.gameType === "most_likely" ? label : t(label));
  const nicknames = players.map((p) => p.nickname);

  const predicting = game.gameType === "this_or_that" && isTwoPlayer(room.mode);
  const partner = partnerOf(me.playerId);
  const mine = game.myAnswer ?? sending;
  const lockedIn = game.myAnswer !== null;
  const answered = new Set(game.answeredPlayerIds);
  const waitingOn = players.filter((p) => !answered.has(p.id));

  async function submit(answer: PlayerAnswer) {
    if (lockedIn || sending) return;
    setSending(answer);
    const ok = await act("answer", `/api/rooms/${room.id}/answer`, { questionId: question!.id, answer });
    if (!ok) setSending(null);
  }

  function choose(optionId: string) {
    play("tap");
    try {
      navigator.vibrate?.(12); // a tiny tap of feedback on phones that support it
    } catch {}
    if (game.gameType === "most_likely") return submit({ targetPlayerId: optionId });
    if (!predicting) return submit({ optionId });
    if (!ownPick) return setOwnPick(optionId);
    return submit({ optionId: ownPick, predictionId: optionId });
  }

  // Which option to highlight, and the step's instruction.
  let selectedId: string | null = null;
  let instruction: string | null = null;
  if (mine?.skipped) {
    selectedId = null;
  } else if (game.gameType === "most_likely") {
    selectedId = mine?.targetPlayerId ?? null;
  } else if (predicting) {
    selectedId = mine ? (mine.predictionId ?? null) : null;
    instruction = mine
      ? t("You picked {option}. Your guess for {name}:", {
          option: optionText(question.options.find((o) => o.id === mine.optionId)?.label ?? ""),
          name: partner?.nickname ?? t("your partner"),
        })
      : ownPick
        ? t("You picked {option}. Now guess {name}'s pick:", {
            option: optionText(question.options.find((o) => o.id === ownPick)?.label ?? ""),
            name: partner?.nickname ?? t("your partner"),
          })
        : t("Step 1: your own pick");
  } else {
    selectedId = mine?.optionId ?? null;
  }

  if (game.myRole === "subject")
    instruction = t("It's about you — answer honestly. {name} is guessing.", {
      name: partner?.nickname ?? t("Your partner"),
    });
  if (game.myRole === "predictor")
    instruction = t("Guess what {name} picks", { name: nicknameOf(question.subjectPlayerId ?? "") });
  if (game.gameType === "most_likely" && !isTwoPlayer(room.mode)) instruction = t("Your vote is anonymous.");

  return (
    <>
      <QuestionProgress game={game} />
      <h1 className="font-heading animate-in fade-in slide-in-from-bottom-2 text-4xl font-extrabold break-words duration-300">
        {translatePrompt(question.prompt, nicknames, t)}
      </h1>
      {instruction && (
        <p className="text-muted-foreground -mt-2 text-lg" aria-live="polite">
          {instruction}
        </p>
      )}

      <div
        className="flex flex-col gap-3"
        role="group"
        aria-label={predicting && ownPick && !lockedIn ? t("Your guess") : t("Answers")}
      >
        {question.options.map((option) => (
          <AnswerButton
            key={option.id}
            option={{ ...option, label: optionText(option.label) }}
            player={
              game.gameType === "most_likely" ? { nickname: option.label, isMe: option.id === me.playerId } : null
            }
            selected={selectedId === option.id}
            dimmed={lockedIn && selectedId !== option.id}
            disabled={lockedIn || sending !== null}
            onClick={() => choose(option.id)}
          />
        ))}
      </div>

      {game.roundIndex === 0 && game.questionIndex === 0 && !lockedIn && <FirstGameTip />}

      {!lockedIn && (
        <div className="flex gap-3">
          {predicting && ownPick && (
            <Button variant="ghost" className="flex-1" onClick={() => setOwnPick(null)} disabled={sending !== null}>
              {t("Change my pick")}
            </Button>
          )}
          <Button
            variant="ghost"
            className="flex-1"
            onClick={() => submit({ skipped: true })}
            disabled={sending !== null}
          >
            {t("Skip this one")}
          </Button>
        </div>
      )}

      <section aria-live="polite" className="bg-card flex flex-col gap-3 rounded-2xl p-4">
        <p className="text-lg font-semibold">
          {lockedIn
            ? `${mine?.skipped ? t("⏭️ Skipped.") : t("🔒 Locked in!")} ${waitingOn.length > 0 ? t("Waiting for {count} more…", { count: waitingOn.length }) : t("Revealing…")}`
            : t("{count} of {total} answered", { count: answered.size, total: players.length })}
        </p>
        <ul className="flex flex-wrap gap-3" aria-label={t("Who has answered")}>
          {players.map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <PlayerAvatar
                nickname={p.nickname}
                className={cn("size-9 text-sm", !answered.has(p.id) && "opacity-40")}
              />
              <span className="text-sm">
                {labelOf(p.id)}
                <span className="text-muted-foreground"> {answered.has(p.id) ? t("✓ answered") : t("thinking…")}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {lockedIn && waitingOn.length > 0 && <NudgeButton />}

      {/* Only for a big group waiting on a straggler: in 2-player games, revealing early just
          throws away the question (and a partner who's really gone is handled by host hand-off). */}
      {me.isHost && room.mode === "circle" && waitingOn.length > 0 && answered.size * 2 >= players.length && (
        <Button
          variant="secondary"
          className="mt-auto"
          disabled={pending !== null}
          onClick={() => act("advance", `/api/rooms/${room.id}/advance`, { stateVersion: game.stateVersion })}
        >
          {t("Reveal now (don't wait)")}
        </Button>
      )}
    </>
  );
}

const NUDGE_COOLDOWN_MS = 8000;

/** Locked in and waiting? Give the others a (friendly, anonymous) buzz. */
function NudgeButton() {
  const t = useT();
  const send = useContext(ReactionsContext);
  const [cooling, setCooling] = useState(false);
  useEffect(() => {
    if (!cooling) return;
    const timer = setTimeout(() => setCooling(false), NUDGE_COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [cooling]);
  if (!send) return null;
  return (
    <Button
      variant="secondary"
      disabled={cooling}
      onClick={() => {
        send(NUDGE);
        setCooling(true);
      }}
    >
      {cooling ? t("Nudged! 👋") : t("⏰ Nudge them")}
    </Button>
  );
}

function AnswerButton({
  option,
  player,
  selected,
  dimmed,
  disabled,
  onClick,
}: {
  option: QuestionOption;
  player: { nickname: string; isMe: boolean } | null;
  selected: boolean;
  dimmed: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "flex min-h-20 items-center gap-3 rounded-3xl border-2 px-5 py-4 text-left text-2xl font-bold transition-all duration-200",
        "focus-visible:ring-ring/60 focus-visible:ring-3 focus-visible:outline-none",
        selected
          ? "pop-in bg-mode-gradient border-transparent text-[oklch(0.18_0.04_300)]"
          : "bg-card border-border enabled:hover:border-ring enabled:active:scale-[0.98]",
        dimmed && "opacity-50",
      )}
    >
      {player && <PlayerAvatar nickname={player.nickname} />}
      <span className="flex-1 break-words">
        {option.label}
        {player?.isMe && <span className="font-normal opacity-70"> {t("(you)")}</span>}
      </span>
      {selected && <Check aria-hidden className="size-7 shrink-0" />}
    </button>
  );
}
