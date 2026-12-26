import { useT } from "@/components/i18n/language";
import { msg } from "@/lib/i18n";
import { HostAdvance } from "./host-button";
import { Badges, Standings } from "./standings";
import type { GameScreenProps } from "./types";

/** S10: standings between rounds (2-player) or badges so far (Circle). */
export function RoundEnd(props: GameScreenProps) {
  const t = useT();
  const { game, room } = props.view;
  const lastRound = game.roundIndex + 1 >= game.roundCount;
  const left = game.roundCount - game.roundIndex - 1;
  return (
    <>
      <section className="animate-in fade-in zoom-in-95 flex flex-col items-center gap-2 text-center duration-500">
        <span aria-hidden className="text-6xl">
          {lastRound ? "🏁" : "🎉"}
        </span>
        <h1 className="font-heading text-4xl font-extrabold">
          {t("Round {round} done!", { round: game.roundIndex + 1 })}
        </h1>
        <p className="text-muted-foreground text-lg">
          {lastRound
            ? t("That was the last round.")
            : left === 1
              ? t("1 more round to go.")
              : t("{count} more rounds to go.", { count: left })}
        </p>
      </section>
      <section aria-labelledby="standings-heading" className="flex flex-col gap-3">
        <h2 id="standings-heading" className="text-lg font-semibold">
          {room.mode === "circle" ? t("Badges so far") : t("Game Score")}
        </h2>
        {room.mode === "circle" ? <Badges view={props.view} /> : <Standings view={props.view} showRound />}
      </section>
      <div className="bg-background sticky bottom-0 z-10 mt-auto flex flex-col pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <HostAdvance
          {...props}
          label={lastRound ? `${t("Finish game")} · ${t("See results")}` : t("Next round")}
          waiting={
            lastRound ? msg("Waiting for {name} to finish…") : msg("Waiting for {name} to start the next round…")
          }
        />
      </div>
    </>
  );
}
