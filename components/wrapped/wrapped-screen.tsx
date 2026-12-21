"use client";

import { SupportLink } from "@/components/support-link";
import { useT } from "@/components/i18n/language";
import { useEffect } from "react";
import { WinnerMoment } from "@/components/fx/winner-moment";
import type { GameScreenProps } from "@/components/game/types";
import { trackClient } from "@/lib/client-api";
import { play } from "@/lib/sound";
import { FeedbackCard } from "./feedback-card";
import { ReactionBar } from "@/components/game/reactions";
import { RematchPanel } from "./rematch-panel";
import { SeriesBanner } from "./series-banner";
import { ShareActions } from "./share-actions";
import {
  reportNames,
  WrappedBadges,
  WrappedBreakdown,
  WrappedHero,
  WrappedHighlightCard,
  WrappedStandings,
} from "./wrapped-sections";

/**
 * S11: the end-of-game Wrapped report. Order is by what people care about most: the verdict
 * and the funniest moment, then Rematch and sharing (above the fold on a phone), then the
 * detailed numbers for anyone who scrolls.
 */
export function WrappedScreen(props: GameScreenProps) {
  const t = useT();
  const { view } = props;
  const report = view.game.wrapped;
  const roomId = view.room.id;
  const fresh = view.game.phaseAgeMs < 5000;
  useEffect(() => trackClient("wrapped_viewed", { mode: view.room.mode }, roomId), [roomId, view.room.mode]);
  useEffect(() => {
    if (fresh && report) play("fanfare");
  }, [fresh, report]);

  if (!report) {
    return <p className="text-muted-foreground text-center text-lg">{t("Wrapping up your results…")}</p>;
  }
  const names = reportNames(report, view.me.playerId, t);
  const twoPlayer = report.mode !== "circle";

  return (
    <>
      {/* Only for phones that were there when the game ended, not for a later refresh. */}
      {fresh && <WinnerMoment />}
      <WrappedHero report={report} meId={view.me.playerId} />
      {report.highlight && <WrappedHighlightCard highlight={report.highlight} names={names} />}
      <div className="flex flex-col gap-3">
        <RematchPanel {...props} />
        <SeriesBanner series={view.game.series} nameOf={names.labelOf} />
      </div>
      <ShareActions roomId={roomId} mode={report.mode} usScore={report.usScore} />
      <ReactionBar />
      {twoPlayer ? <WrappedStandings report={report} names={names} /> : <WrappedBadges report={report} names={names} />}
      {/* Hidden when nothing was scoreable (e.g. the game ended early): all-dash bars say nothing. */}
      {twoPlayer && report.rounds.some((r) => r.possible > 0) && <WrappedBreakdown report={report} />}
      <FeedbackCard roomId={roomId} />
      <SupportLink placement="quiz_results" />
    </>
  );
}
