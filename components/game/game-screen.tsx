"use client";

import { WrappedScreen } from "@/components/wrapped/wrapped-screen";
import { QuestionScreen } from "./question-screen";
import { RevealScreen } from "./reveal-screen";
import { RoundEnd } from "./round-end";
import { RoundIntro } from "./round-intro";
import type { GameScreenProps } from "./types";

/** Renders whichever step the server says the game is on, fading each new step in. */
export function GameScreen(props: GameScreenProps) {
  const { game } = props.view;
  // Keyed by version so each step mounts fresh (resets local state and replays its entrance).
  const key = `${game.sessionId}:${game.stateVersion}`;
  // Same question across "someone answered" updates: key by question, not version.
  const questionKey = `${game.sessionId}:${game.roundIndex}.${game.questionIndex}`;
  const stepKey = game.phase === "QUESTION_OPEN" ? questionKey : game.phase === "FINISHED" ? "finished" : key;
  return (
    // Opacity only: a transform here would trap the fixed overlays (trophy, reactions) inside it.
    <div key={stepKey} className="animate-in fade-in flex flex-1 flex-col gap-6 duration-300">
      <Step {...props} />
    </div>
  );
}

function Step(props: GameScreenProps) {
  switch (props.view.game.phase) {
    case "ROUND_INTRO":
      return <RoundIntro {...props} />;
    case "QUESTION_OPEN":
      return <QuestionScreen {...props} />;
    case "REVEAL":
      return <RevealScreen {...props} />;
    case "SCOREBOARD":
      return <RoundEnd {...props} />;
    case "FINISHED":
      return <WrappedScreen {...props} />;
  }
}
