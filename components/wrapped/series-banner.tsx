import { useT } from "@/components/i18n/language";
import { seriesHeadline } from "@/lib/game/series";
import type { Series } from "@/types/game";

/** "Ana leads the series 2–1": what carries over between rematches in one room. */
export function SeriesBanner({ series, nameOf }: { series: Series | null; nameOf: (id: string) => string }) {
  const t = useT();
  if (!series) return null;
  return (
    <p className="border-mode-gradient rounded-2xl px-4 py-3 text-center text-base font-semibold" data-testid="series">
      🏆 {seriesHeadline(series, nameOf, t)}
      <span className="text-muted-foreground block text-sm font-normal">
        {t("{count} games in this room", { count: series.games })}
        {series.draws > 0 ? ` · ${t("{count} tied", { count: series.draws })}` : ""}
      </span>
    </p>
  );
}
