"use client";

import { SupportLink } from "@/components/support-link";
import { T, useT } from "@/components/i18n/language";
import { msg } from "@/lib/i18n";
import { useEffect } from "react";
import { ReactionBar } from "@/components/game/reactions";
import { Button } from "@/components/ui/button";
import { FeedbackCard } from "@/components/wrapped/feedback-card";
import { RematchPanel } from "@/components/wrapped/rematch-panel";
import { ShareActions } from "@/components/wrapped/share-actions";
import type { ChainReveal, Layer } from "@/lib/chaos/projections";
import { chaosHeadline, TITLE_EMOJI, type MutationMoment } from "@/lib/chaos/wrapped";
import { trackClient } from "@/lib/client-api";
import type { ChaosScreenProps } from "./chaos-screen";
import { LayersView } from "./layers-view";

/** One chain's lineage, step by step: what it was, what each mutation did, who spotted it. */
export function ChaosReveal({ view, act, pending }: ChaosScreenProps) {
  const t = useT();
  const { chaos, room, me, players } = view;
  const current = chaos.reveals.at(-1);
  if (!current) return null;
  const nameOf = (id: string) =>
    id === me.playerId ? t("You") : (players.find((p) => p.id === id)?.nickname ?? t("Someone who left"));
  const last = current.chain === chaos.chainCount - 1;

  return (
    <>
      <p className="text-muted-foreground text-base font-semibold">
        {t("Chain {number} · the reveal", { number: current.chain + 1 })}
      </p>
      <Lineage reveal={current} nameOf={nameOf} meId={me.playerId} />
      <ReactionBar />
      {me.isHost ? (
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            disabled={pending !== null}
            onClick={() =>
              act("reveal", `/api/rooms/${room.id}/chaos/advance`, {
                stateVersion: chaos.stateVersion,
                action: "reveal_next",
              })
            }
          >
            {last ? t("See results") : t("Next chain")}
          </Button>
          <Button
            variant="ghost"
            disabled={pending !== null}
            onClick={() =>
              act("finish", `/api/rooms/${room.id}/chaos/advance`, {
                stateVersion: chaos.stateVersion,
                action: "finish",
              })
            }
          >
            {t("Skip to results")}
          </Button>
        </div>
      ) : (
        <p className="bg-card rounded-2xl p-4 text-center text-lg" aria-live="polite">
          <T
            text={msg("Waiting for {name} to show the next one…")}
            vars={{ name: <strong>{players.find((p) => p.isHost)?.nickname ?? t("the host")}</strong> }}
          />
        </p>
      )}
    </>
  );
}

function Lineage({ reveal, nameOf, meId }: { reveal: ChainReveal; nameOf: (id: string) => string; meId: string }) {
  const t = useT();
  const upTo = (step: number): Layer[] => reveal.layers.filter((l) => l.step <= step);
  const spotted = (step: number) => {
    const ds = reveal.detections.filter((d) => d.step === step && d.mutationRight !== null);
    return {
      right: ds.filter((d) => d.mutationRight).length,
      total: ds.length,
      me: ds.find((d) => d.playerId === meId),
    };
  };
  const original = reveal.detections.filter((d) => d.step === 3 && d.objectRight !== null);

  return (
    <ol className="flex flex-col gap-5" aria-label={t("How this chain evolved")}>
      <li className="flex flex-col gap-2">
        <h2 className="font-heading text-2xl font-extrabold">
          {t("It started as…")} <span className="text-mode-gradient">{t(reveal.object.label)}</span>
        </h2>
        <p className="text-muted-foreground text-base">{t("drawn by {name}", { name: nameOf(reveal.creatorId) })}</p>
        <LayersView layers={upTo(1)} label={t("The original {object}", { object: t(reveal.object.label) })} />
        {original.length > 0 && (
          <p className="text-base">
            🔎{" "}
            {t("{count} of {total} guessed what it was", {
              count: original.filter((d) => d.objectRight).length,
              total: original.length,
            })}
          </p>
        )}
      </li>
      {reveal.mutations.map((m) => {
        const s = spotted(m.step === 2 ? 3 : 5);
        return (
          <li key={m.id} className="flex flex-col gap-2">
            <h2 className="font-heading text-2xl font-extrabold">
              + <span className="text-mode-gradient">{t(m.label)}</span>
            </h2>
            <p className="text-muted-foreground text-base">
              {t("secret mutation by {name}", { name: nameOf(m.mutatorId) })}
            </p>
            <LayersView layers={upTo(m.step)} label={t("After {mutation}", { mutation: t(m.label) })} />
            {s.total > 0 && (
              <p className="text-base">
                🔎 {t("{count} of {total} spotted it", { count: s.right, total: s.total })}
                {s.me && <strong> · {s.me.mutationRight ? t("you got it! 🎉") : t("not this time")}</strong>}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** End of the match: the frozen Group Wrapped — titles, points or the duo's sync, best moments, share, rematch. */
export function ChaosRecap({ view, act, pending }: ChaosScreenProps) {
  const t = useT();
  const { chaos, me, room } = view;
  const report = chaos.wrapped;
  useEffect(
    () => trackClient("wrapped_viewed", { mode: room.mode, game: "mutation_machine" }, room.id),
    [room.id, room.mode],
  );
  if (!report) return <p className="text-muted-foreground text-center text-lg">{t("Wrapping up your results…")}</p>;
  const nameOf = (id: string) =>
    id === me.playerId ? t("You") : (report.players.find((p) => p.id === id)?.nickname ?? t("Someone who left"));

  return (
    <>
      <header className="flex flex-col gap-1 text-center">
        <p className="text-muted-foreground text-base font-semibold tracking-widest uppercase">Mutation Machine</p>
        <h1 className="font-heading text-4xl font-extrabold">🏁 {t("That's the chaos!")}</h1>
        {(report.sync !== null || report.spotRate !== null) && (
          <p className="text-lg">
            {report.isDuo && (
              <>
                {t("Team score")} <strong>{report.teamScore}</strong> ·{" "}
              </>
            )}
            <strong>{chaosHeadline(report, t)}</strong>
          </p>
        )}
      </header>
      <ul className="flex flex-col gap-2" aria-label={t("Titles")}>
        {report.players.map((p) => (
          <li key={p.id} className="bg-card flex items-center justify-between gap-3 rounded-2xl p-4">
            <span className="flex min-w-0 flex-col">
              <span className="text-lg font-bold break-words">{nameOf(p.id)}</span>
              <span className="text-muted-foreground text-base">
                {TITLE_EMOJI[p.title]} {t(p.title)}
              </span>
            </span>
            {!report.isDuo && <span className="font-heading text-2xl font-extrabold tabular-nums">{p.points}</span>}
          </li>
        ))}
      </ul>
      {report.sneakiest && <MomentCard title={t("🌪️ Sneakiest mutation")} moment={report.sneakiest} nameOf={nameOf} />}
      {report.clearest && <MomentCard title={t("🔎 Clearest mutation")} moment={report.clearest} nameOf={nameOf} />}
      <ReactionBar />
      <RematchPanel view={view} act={act} pending={pending} />
      <ShareActions roomId={room.id} mode={room.mode} game="chaos" />
      <FeedbackCard roomId={room.id} />
      <SupportLink placement="chaos_results" />
    </>
  );
}

function MomentCard({
  title,
  moment,
  nameOf,
}: {
  title: string;
  moment: MutationMoment;
  nameOf: (id: string) => string;
}) {
  const t = useT();
  return (
    <section className="border-mode-gradient flex flex-col gap-1 rounded-3xl p-4">
      <h2 className="text-muted-foreground text-base font-semibold">{title}</h2>
      <p className="text-xl font-bold break-words">
        {t(moment.object)} + <span className="text-mode-gradient">{t(moment.label)}</span>
      </p>
      <p className="text-base">
        {t("by {name}", { name: nameOf(moment.mutatorId) })} ·{" "}
        {t("{count} of {total} spotted it", { count: moment.spotted, total: moment.guesses })}
      </p>
    </section>
  );
}
