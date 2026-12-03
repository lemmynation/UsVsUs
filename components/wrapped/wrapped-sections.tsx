import { useT } from "@/components/i18n/language";
import { CountUp } from "@/components/fx/count-up";
import { PlayerAvatar } from "@/components/room/player-avatar";
import { GradientText } from "@/components/ui/gradient-text";
import { CATEGORY_META, GAME_TYPE_META, percentOf, wrappedHeadline } from "@/lib/game/presentation";
import { MODE_META } from "@/lib/modes";
import { translateRoast } from "@/lib/game/wrapped";
import { english, translatePrompt, type Translate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useId } from "react";
import type { WrappedHighlight, WrappedReport } from "@/types/game";

/** Name lookups from the report's own snapshot, so people who left later still have names. */
export function reportNames(report: WrappedReport, meId: string, t: Translate = english) {
  const nicknameOf = (id: string) => report.players.find((p) => p.id === id)?.nickname ?? t("Someone who left");
  return { nicknameOf, labelOf: (id: string) => (id === meId ? t("You") : nicknameOf(id)) };
}

type Names = ReturnType<typeof reportNames>;

/** Headline, Us Score and the roast line. */
export function WrappedHero({ report, meId }: { report: WrappedReport; meId: string }) {
  const t = useT();
  const subtitle = report.roomName ?? t("{label} night", { label: t(MODE_META[report.mode].label) });
  return (
    <section className="animate-in fade-in zoom-in-95 flex flex-col items-center gap-3 text-center duration-500">
      <p className="text-muted-foreground text-base font-semibold tracking-widest uppercase">{subtitle} · Wrapped</p>
      <h1 className="font-heading text-4xl font-extrabold text-balance break-words">
        <GradientText>{wrappedHeadline(report, meId, t)}</GradientText>
      </h1>
      {/* The roast is the personal, quotable line: it leads, big. */}
      <p className="font-heading text-2xl leading-snug font-extrabold text-balance">“{translateRoast(report, t)}”</p>
      {report.usScore !== null && (
        <div className="border-mode-gradient flex items-center gap-4 rounded-3xl px-5 py-3">
          <span className="font-heading text-5xl font-extrabold tabular-nums">
            <CountUp to={report.usScore} ms={1400} />
            <span className="text-muted-foreground text-xl">/100</span>
          </span>
          <span className="flex flex-col text-left">
            <span className="text-base font-bold">{t("Us Score")}</span>
            <span className="text-muted-foreground text-sm">
              {t("Your team score: how well you two know each other")}
            </span>
          </span>
        </div>
      )}
      {report.endedEarly && (
        <p className="text-muted-foreground text-lg">{t("Everyone else left, so the game ended early.")}</p>
      )}
    </section>
  );
}

/** 2-player final Game Score. */
export function WrappedStandings({ report, names }: { report: WrappedReport; names: Names }) {
  const t = useT();
  const winners = new Set(report.winnerIds ?? []);
  return (
    <Section title={t("Game Score")} hint={t("Head to head: who read the other best.")}>
      <ol className="flex flex-col gap-2" aria-label={t("Final Game Score")}>
        {report.players.map((p) => (
          <li
            key={p.id}
            className={cn(
              "flex items-center gap-3 rounded-2xl p-3",
              winners.has(p.id) && winners.size === 1 ? "border-mode-gradient" : "bg-card",
            )}
          >
            <PlayerAvatar nickname={p.nickname} />
            <span className="min-w-0 flex-1 text-lg font-semibold break-words">
              {names.labelOf(p.id)}{" "}
              {winners.has(p.id) && winners.size === 1 && <span aria-label={t("winner")}>👑</span>}
            </span>
            <span className="text-2xl font-extrabold tabular-nums">{p.points}</span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Circle: everyone's badges for the night. */
export function WrappedBadges({ report, names }: { report: WrappedReport; names: Names }) {
  const t = useT();
  return (
    <Section title={t("Tonight's awards")}>
      {report.awards.length === 0 ? (
        <p className="text-muted-foreground text-lg">{t("No badges handed out this time.")}</p>
      ) : (
        <ul className="flex flex-col gap-2" aria-label={t("Awards")}>
          {report.players.map((p) => (
            <li key={p.id} className="bg-card flex items-start gap-3 rounded-2xl p-3">
              <PlayerAvatar nickname={p.nickname} />
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-lg font-semibold break-words">{names.labelOf(p.id)}</span>
                {p.awards.length === 0 ? (
                  <span className="text-muted-foreground text-base">{t("Flew under the radar 🕵️")}</span>
                ) : (
                  <span className="flex flex-wrap gap-1.5">
                    {p.awards.map((label, i) => (
                      <span key={i} className="bg-muted rounded-full px-2.5 py-0.5 text-sm font-semibold">
                        {t(label)}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

const TOP_CATEGORIES = 3;

/** Points per round, and the strongest categories (2-player). */
export function WrappedBreakdown({ report }: { report: WrappedReport }) {
  const t = useT();
  return (
    <>
      <Section title={t("Round by round")}>
        <ul className="flex flex-col gap-2" aria-label={t("Rounds")}>
          {report.rounds.map((r, i) => (
            <Bar
              key={i}
              label={`${GAME_TYPE_META[r.gameType].emoji} ${GAME_TYPE_META[r.gameType].title}`}
              earned={r.earned}
              possible={r.possible}
            />
          ))}
        </ul>
      </Section>
      {report.categories.length > 0 && (
        <Section title={t("Your strongest topics")}>
          <ul className="flex flex-col gap-2" aria-label={t("Categories")}>
            {report.categories.slice(0, TOP_CATEGORIES).map((c) => (
              <Bar
                key={c.category}
                label={`${CATEGORY_META[c.category].emoji} ${t(CATEGORY_META[c.category].label)}`}
                earned={c.earned}
                possible={c.possible}
              />
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function Bar({ label, earned, possible }: { label: string; earned: number; possible: number }) {
  const pct = percentOf(earned, possible);
  return (
    <li className="bg-card relative overflow-hidden rounded-2xl p-3">
      <div aria-hidden className="bg-mode-gradient absolute inset-y-0 left-0 opacity-30" style={{ width: `${pct}%` }} />
      <div className="relative flex items-center justify-between gap-3">
        <span className="min-w-0 text-lg font-semibold break-words">{label}</span>
        <span className="shrink-0 text-base font-bold tabular-nums">
          {possible > 0 ? `${earned} / ${possible}` : "—"}
        </span>
      </div>
    </li>
  );
}

/** The most surprising disagreement (2-player) or the biggest split (Circle). */
export function WrappedHighlightCard({ highlight, names }: { highlight: WrappedHighlight; names: Names }) {
  const t = useT();
  const title = highlight.kind === "disagreement" ? t("😬 Your biggest plot twist") : t("🍿 The great divide");
  return (
    <Section title={title}>
      <div className="border-mode-gradient flex flex-col gap-3 rounded-3xl p-4">
        <p className="text-xl font-bold break-words">
          {translatePrompt(
            highlight.prompt,
            highlight.kind === "disagreement" ? highlight.lines.map((l) => names.nicknameOf(l.playerId)) : [],
            t,
          )}
        </p>
        {highlight.kind === "disagreement" ? (
          <ul className="flex flex-col gap-2">
            {highlight.lines.map((line) => (
              <li key={line.playerId} className="flex items-center gap-3">
                <PlayerAvatar nickname={names.nicknameOf(line.playerId)} className="size-9 text-sm" />
                <span className="min-w-0 text-base break-words">
                  <strong>{names.labelOf(line.playerId)}</strong> {t(line.verb)}{" "}
                  <strong>{highlight.gameType === "most_likely" ? line.answer : t(line.answer)}</strong>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-1">
            {highlight.counts.map((c) => (
              <li key={c.label} className="flex justify-between gap-3 text-base">
                <span className="min-w-0 break-words">{t(c.label)}</span>
                <strong className="shrink-0">
                  {c.count === 1 ? t("1 pick") : t("{count} picks", { count: c.count })}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-col">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        {hint && <p className="text-muted-foreground text-base">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
