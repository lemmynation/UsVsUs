/**
 * The 1080×1920 portrait share card (design doc §7), rendered to PNG by
 * `next/og`. Satori supports only flexbox and inline styles: every element with
 * more than one child needs `display: flex`. Names are nicknames (no "You"),
 * because the card is seen by people outside the room. Circle cards show badge
 * winners only — never who voted for whom.
 */
import { CATEGORY_META, formatNames, percentOf, wrappedHeadline } from "@/lib/game/presentation";
import { translateRoast } from "@/lib/game/wrapped";
import { translate, translatePrompt, type Language, type Translate } from "@/lib/i18n";
import { MODE_META } from "@/lib/modes";
import type { WrappedReport } from "@/types/game";
import type { Mode } from "@/types/room";

export const SHARE_CARD_SIZE = { width: 1080, height: 1920 } as const;

/** sRGB versions of the app's mode accents (globals.css uses oklch, which Satori can't parse). */
export const MODE_COLORS: Record<Mode, [string, string]> = {
  couple: ["#ff6f9f", "#a65cf0"],
  friends: ["#58a6f2", "#7b5cf0"],
  circle: ["#f5a23d", "#a65cf0"],
};
export const BG = "#1a1325";
export const CARD = "#271d36";
export const FG = "#f6f2fb";
export const MUTED = "#bbb1cc";

const MAX_AWARD_ROWS = 5;
/** Ties of more people than this read as "4-way tie" on the card. */
const MAX_NAMED_TIE = 3;

export function ShareCard({
  report,
  site,
  language = "en",
}: {
  report: WrappedReport;
  site: string;
  language?: Language;
}) {
  const t: Translate = (text, vars) => translate(language, text, vars);
  const [from, to] = MODE_COLORS[report.mode];
  const gradient = `linear-gradient(135deg, ${from}, ${to})`;
  const twoPlayer = report.mode !== "circle";
  const subtitle = report.roomName ?? t("{label} night", { label: t(MODE_META[report.mode].label) });
  const topCategory = report.categories[0];
  const nick = (id: string) => report.players.find((p) => p.id === id)?.nickname ?? "?";
  const twist = report.highlight?.kind === "disagreement" ? report.highlight : null;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: BG,
        backgroundImage: `radial-gradient(circle at 50% 0%, ${from}66, ${BG} 62%)`,
        color: FG,
        padding: "100px 84px 80px",
        fontSize: 40,
        gap: 44,
        // Sections spread over the card, so a short report doesn't leave a hole above the footer.
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", fontSize: 32, letterSpacing: 8, color: MUTED }}>
          {`US VS. US · ${subtitle.toUpperCase()}`}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 92,
            lineHeight: 1.08,
            textAlign: "center",
            justifyContent: "center",
            backgroundImage: gradient,
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {wrappedHeadline(report, null, t)}
        </div>
      </div>

      {/* The roast is the line people quote: big, near the top. */}
      <div style={{ display: "flex", justifyContent: "center", textAlign: "center", fontSize: 62, lineHeight: 1.22 }}>
        {`“${translateRoast(report, t)}”`}
      </div>

      {report.usScore !== null && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 36,
              padding: "28px 64px",
              borderRadius: 60,
              backgroundImage: gradient,
              color: BG,
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", fontSize: 170, lineHeight: 1 }}>
              {report.usScore}
              <span style={{ fontSize: 56 }}>/100</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", fontSize: 40, lineHeight: 1.15 }}>
              <span>Us</span>
              <span>Score</span>
            </div>
          </div>
        </div>
      )}

      {twoPlayer ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {report.players.map((p) => (
            <Row
              key={p.id}
              left={p.nickname}
              right={t("{points} pts", { points: p.points })}
              highlight={report.winnerIds?.[0] === p.id}
            />
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {report.awards.slice(0, MAX_AWARD_ROWS).map((a, i) => (
            <Row
              key={i}
              left={t(a.label)}
              right={formatNames(
                a.playerIds.map((id) => nick(id)),
                MAX_NAMED_TIE,
                t,
              )}
            />
          ))}
          {report.awards.length === 0 && (
            <div style={{ display: "flex", justifyContent: "center", color: MUTED }}>{t("No badges this time")}</div>
          )}
        </div>
      )}

      {/* 2-player: the funniest disagreement (only what the reveal already showed, nicknames only). */}
      {twist ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            padding: "32px 40px",
            borderRadius: 40,
            backgroundColor: CARD,
            border: `4px solid ${from}`,
          }}
        >
          <div style={{ display: "flex", fontSize: 32, color: MUTED }}>{`😬 ${t("BIGGEST PLOT TWIST")}`}</div>
          <div style={{ display: "flex", fontSize: 44, lineHeight: 1.2 }}>
            {translatePrompt(
              twist.prompt,
              twist.lines.map((l) => nick(l.playerId)),
              t,
            )}
          </div>
          {twist.lines.map((line) => (
            <div key={line.playerId} style={{ display: "flex", fontSize: 40, color: MUTED }}>
              {`${nick(line.playerId)} ${t(line.verb)} `}
              <span style={{ color: FG, marginLeft: 12 }}>
                {twist.gameType === "most_likely" ? line.answer : t(line.answer)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        topCategory &&
        topCategory.possible > 0 && (
          <div style={{ display: "flex", justifyContent: "center", color: MUTED, fontSize: 40 }}>
            {`${t("Best topic:")} ${CATEGORY_META[topCategory.category].emoji} ${t(CATEGORY_META[topCategory.category].label)} · ${percentOf(topCategory.earned, topCategory.possible)}%`}
          </div>
        )
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", fontSize: 46 }}>{t("How well do you really know your people?")}</div>
        <div style={{ display: "flex", fontSize: 40, color: from }}>
          {t("Play free at {site} · no app needed", { site })}
        </div>
      </div>
    </div>
  );
}

export function Row({ left, right, highlight = false }: { left: string; right: string; highlight?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 24,
        padding: "28px 40px",
        borderRadius: 40,
        backgroundColor: CARD,
        border: highlight ? `4px solid ${FG}` : `4px solid ${CARD}`,
        fontSize: 48,
      }}
    >
      <div style={{ display: "flex", flex: 1, minWidth: 0 }}>{left}</div>
      <div style={{ display: "flex", maxWidth: "48%", justifyContent: "flex-end", textAlign: "right" }}>{right}</div>
    </div>
  );
}
