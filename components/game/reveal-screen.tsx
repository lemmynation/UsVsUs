"use client";

import { T, useT } from "@/components/i18n/language";
import { msg, translatePrompt } from "@/lib/i18n";
import { PlayerAvatar } from "@/components/room/player-avatar";
import { GradientText } from "@/components/ui/gradient-text";
import { useEffect } from "react";
import { STREAK_CALLOUT } from "@/lib/game/moments";
import { revealCue, revealHeadline, tallyAnswers } from "@/lib/game/presentation";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { PlayerAnswer, QuestionOption } from "@/types/game";
import { HostAdvance } from "./host-button";
import { playerNames } from "./names";
import { QuestionProgress } from "./question-progress";
import { ReactionBar } from "./reactions";
import { Callouts, Celebration, Drumroll, useDrumroll } from "./reveal-moments";
import type { GameScreenProps } from "./types";

/** S09: the reveal — answers (or anonymous votes), points, and a short reaction. */
export function RevealScreen(props: GameScreenProps) {
  const t = useT();
  const { view } = props;
  const { room, game } = view;
  const { question, reveal } = game;
  const counting = useDrumroll(game.phaseAgeMs);
  // The sound lands with the answers, once (not when a late phone skips the drumroll mid-reveal).
  const cue =
    reveal &&
    revealCue({
      mode: room.mode,
      meId: view.me.playerId,
      myRole: game.myRole,
      reveal,
      streak: game.moments?.streak ?? 0,
      streakCallout: STREAK_CALLOUT,
    });
  const fresh = game.phaseAgeMs < 5000;
  useEffect(() => {
    if (!counting && cue && fresh) play(cue);
  }, [counting, cue, fresh]);
  if (!question || !reveal) return null;
  const prompt = translatePrompt(
    question.prompt,
    view.players.map((p) => p.nickname),
    t,
  );

  if (counting) {
    return (
      <>
        <QuestionProgress game={game} />
        <h1 className="font-heading text-3xl font-extrabold break-words">{prompt}</h1>
        <Drumroll />
      </>
    );
  }

  const names = playerNames(view, t);
  const me = view.me.playerId;
  // Scored on this one, or (Circle) the room handed you the badge.
  const nailedIt = (reveal.points[me] ?? 0) > 0 || (reveal.award?.playerIds.includes(me) ?? false);
  const lastInRound = game.questionIndex + 1 >= game.questionCount;
  const optionLabel = (id?: string) => t(question.options.find((o) => o.id === id)?.label ?? "—");

  let body: React.ReactNode;
  if (reveal.votes) {
    body = <VoteBars votes={reveal.votes} options={question.options} names={names} />;
  } else if (game.gameType === "mind_reader") {
    body = <MindReaderResult view={view} optionLabel={optionLabel} />;
  } else if (game.gameType === "this_or_that" && room.mode !== "circle") {
    body = (
      <ul className="flex flex-col gap-3" aria-label={t("Answers")}>
        {(reveal.answers ?? []).map(({ playerId, answer }, i) => (
          <ResultCard
            key={playerId}
            playerId={playerId}
            names={names}
            points={reveal.points[playerId]}
            skipped={answer.skipped}
            delay={i}
          >
            {answer.skipped ? (
              t("Skipped")
            ) : (
              <>
                <T
                  text="Picked {pick} · guessed {guess}"
                  vars={{
                    pick: <strong>{optionLabel(answer.optionId)}</strong>,
                    guess: <strong>{optionLabel(answer.predictionId)}</strong>,
                  }}
                />
              </>
            )}
          </ResultCard>
        ))}
      </ul>
    );
  } else if (game.gameType === "most_likely") {
    body = (
      <ul className="flex flex-col gap-3" aria-label={t("Votes")}>
        {(reveal.answers ?? []).map(({ playerId, answer }, i) => (
          <ResultCard
            key={playerId}
            playerId={playerId}
            names={names}
            points={reveal.points[playerId]}
            skipped={answer.skipped}
            delay={i}
          >
            {answer.skipped ? (
              t("Skipped")
            ) : (
              <>
                <T text="Picked {pick}" vars={{ pick: <strong>{names.labelOf(answer.targetPlayerId!)}</strong> }} />
              </>
            )}
          </ResultCard>
        ))}
      </ul>
    );
  } else {
    body = <GroupPicks answers={reveal.answers ?? []} options={question.options} names={names} />;
  }

  return (
    <>
      <QuestionProgress game={game} />
      <h1 className="font-heading text-3xl font-extrabold break-words">{prompt}</h1>
      <p className="font-heading animate-in fade-in zoom-in-90 text-3xl font-extrabold duration-700" aria-live="polite">
        <GradientText>
          {revealHeadline({
            gameType: game.gameType,
            mode: room.mode,
            reveal,
            options: question.options,
            subjectPlayerId: question.subjectPlayerId,
            nameOf: names.labelOf,
            t,
          })}
        </GradientText>
      </p>
      <Callouts moments={game.moments} nameOf={names.labelOf} />
      {nailedIt && <Celebration />}
      {body}
      <ReactionBar />
      {/* 2-player cards already say "Skipped"; group views only show who picked something. */}
      {reveal.skippedCount > 0 && room.mode === "circle" && (
        <p className="text-muted-foreground text-base">{t("{count} skipped", { count: reveal.skippedCount })}</p>
      )}
      <div className="mt-auto flex flex-col">
        <HostAdvance
          {...props}
          label={lastInRound ? t("End round") : t("Next question")}
          waiting={lastInRound ? msg("Waiting for {name} to end the round…") : msg("Waiting for {name} to move on…")}
        />
      </div>
    </>
  );
}

type Names = ReturnType<typeof playerNames>;

function ResultCard({
  playerId,
  names,
  points,
  showPoints = true,
  skipped = false,
  delay,
  children,
}: {
  playerId: string;
  names: Names;
  points: number | undefined;
  /** False for the Mind Reader subject, who can't score on their own question. */
  showPoints?: boolean;
  /** Skipped answers get no verdict stamp. */
  skipped?: boolean;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        "animate-in fade-in slide-in-from-bottom-4 fill-mode-both relative flex items-center gap-3 rounded-3xl border-2 p-4 duration-500",
        points ? "border-mode-gradient" : "bg-card border-border",
      )}
      style={{ animationDelay: `${150 + delay * 200}ms` }}
    >
      {showPoints && !skipped && <VerdictStamp hit={!!points} delayMs={550 + delay * 200} />}
      <PlayerAvatar nickname={names.nicknameOf(playerId)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-lg font-bold">{names.labelOf(playerId)}</span>
        <span className="text-base break-words">{children}</span>
      </div>
      {showPoints && <PointsBadge points={points} />}
    </li>
  );
}

/** "Nailed it" / "Missed" thuds onto the card corner once the card has landed. */
function VerdictStamp({ hit, delayMs }: { hit: boolean; delayMs: number }) {
  const t = useT();
  return (
    <span
      aria-hidden
      className={cn(
        "stamp-in absolute -top-3 right-4 rounded-lg border-2 border-(--us-ink) px-2 py-0.5 text-xs font-extrabold tracking-wide text-(--us-ink) uppercase shadow-[2px_2px_0_0_var(--us-ink)]",
        hit ? "bg-(--us-yellow)" : "bg-white",
      )}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {hit ? t("✓ Nailed it") : t("✗ Missed")}
    </span>
  );
}

function PointsBadge({ points }: { points: number | undefined }) {
  return points ? (
    <span className="bg-mode-gradient shrink-0 rounded-full px-3 py-1 text-base font-bold text-[oklch(0.18_0.04_300)]">
      +{points}
    </span>
  ) : (
    <span className="text-muted-foreground shrink-0 text-base">+0</span>
  );
}

function MindReaderResult({
  view,
  optionLabel,
}: {
  view: GameScreenProps["view"];
  optionLabel: (id?: string) => string;
}) {
  const { game } = view;
  const t = useT();
  const names = playerNames(view, t);
  const subjectId = game.question!.subjectPlayerId;
  const answers = game.reveal!.answers ?? [];
  const truth = answers.find((a) => a.playerId === subjectId)?.answer;
  const guesses = answers.filter((a) => a.playerId !== subjectId);
  const describe = (answer: PlayerAnswer) => (answer.skipped ? t("Skipped") : optionLabel(answer.optionId));

  return (
    <ul className="flex flex-col gap-3" aria-label={t("Answers")}>
      {/* Subject first, then the guess, then points (design doc §6.1). */}
      <ResultCard playerId={subjectId ?? ""} names={names} points={undefined} showPoints={false} delay={0}>
        <T text="Really picked {pick}" vars={{ pick: <strong>{truth ? describe(truth) : t("nothing")}</strong> }} />
      </ResultCard>
      {guesses.map(({ playerId, answer }, i) => (
        <ResultCard
          key={playerId}
          playerId={playerId}
          names={names}
          points={game.reveal!.points[playerId]}
          skipped={answer.skipped}
          delay={i + 1}
        >
          <T text="Guessed {pick}" vars={{ pick: <strong>{describe(answer)}</strong> }} />
          {!answer.skipped && truth && !truth.skipped && (answer.optionId === truth.optionId ? " ✓" : " ✗")}
        </ResultCard>
      ))}
    </ul>
  );
}

/** Circle's Who's More Likely: anonymous counts only — who voted for whom never reaches the phone. */
function VoteBars({
  votes,
  options,
  names,
}: {
  votes: Array<{ targetPlayerId: string; count: number }>;
  options: QuestionOption[];
  names: Names;
}) {
  const t = useT();
  const total = votes.reduce((n, v) => n + v.count, 0);
  const withZeros = options.map((o) => ({
    targetPlayerId: o.id,
    count: votes.find((v) => v.targetPlayerId === o.id)?.count ?? 0,
  }));
  withZeros.sort((a, b) => b.count - a.count);
  return (
    <ul className="flex flex-col gap-2" aria-label={t("Votes")}>
      {withZeros.map(({ targetPlayerId, count }, i) => {
        const pct = total ? Math.round((count / total) * 100) : 0;
        return (
          <li
            key={targetPlayerId}
            className="animate-in fade-in slide-in-from-left-4 fill-mode-both bg-card relative overflow-hidden rounded-2xl p-3 duration-500"
            style={{ animationDelay: `${100 + i * 150}ms` }}
          >
            <div
              aria-hidden
              className="bg-mode-gradient absolute inset-y-0 left-0 opacity-30 transition-[width] duration-700"
              style={{ width: `${pct}%` }}
            />
            <div className="relative flex items-center gap-3">
              <PlayerAvatar nickname={names.nicknameOf(targetPlayerId)} className="size-9 text-sm" />
              <span className="flex-1 text-lg font-semibold">{names.labelOf(targetPlayerId)}</span>
              <span className="text-base font-bold">
                {count === 1 ? t("1 vote") : t("{count} votes", { count })} · {pct}%
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Circle's This or That: who picked what (not anonymous, like a show of hands). */
function GroupPicks({
  answers,
  options,
  names,
}: {
  answers: Array<{ playerId: string; answer: PlayerAnswer }>;
  options: QuestionOption[];
  names: Names;
}) {
  const t = useT();
  return (
    <ul className="flex flex-col gap-3" aria-label={t("Answers")}>
      {tallyAnswers(options, answers).map(({ option, playerIds }, i) => (
        <li
          key={option.id}
          className={cn(
            "animate-in fade-in slide-in-from-bottom-4 fill-mode-both flex flex-col gap-3 rounded-3xl border-2 p-5 duration-500",
            playerIds.length > 0 ? "border-mode-gradient" : "bg-card border-border opacity-60",
          )}
          style={{ animationDelay: `${150 + i * 200}ms` }}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-2xl font-bold break-words">{t(option.label)}</span>
            <span className="text-muted-foreground shrink-0 text-base">
              {playerIds.length === 1 ? t("1 pick") : t("{count} picks", { count: playerIds.length })}
            </span>
          </div>
          {playerIds.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {playerIds.map((id) => (
                <li key={id} className="flex items-center gap-2">
                  <PlayerAvatar nickname={names.nicknameOf(id)} className="size-9 text-sm" />
                  <span className="text-base font-semibold">{names.labelOf(id)}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
