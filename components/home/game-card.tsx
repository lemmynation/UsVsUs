import { T } from "@/components/i18n/language";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { createHref, howToPlay, type GameMeta } from "@/lib/games";
import { cn } from "@/lib/utils";
import type { Mode } from "@/types/room";

/** The steps of a game, folded away until someone wants them (no JS needed). `children` shows above the steps. */
export function HowToPlay({
  game,
  mode,
  open = false,
  children,
}: {
  game: GameMeta;
  /** Where it's known, since the rounds differ per mode. */
  mode?: Mode;
  open?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <details open={open} className="group rounded-2xl bg-white/5 px-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-base font-semibold [&::-webkit-details-marker]:hidden">
        <T text="How to play" />
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      {children}
      <ol className="text-muted-foreground flex list-decimal flex-col gap-2 pb-4 pl-5 text-base">
        {howToPlay(game, mode).map((step) => (
          <li key={step}>
            <T text={step} />
          </li>
        ))}
      </ol>
    </details>
  );
}

/** A game on the home page, as a sticker: what it is, how long, and (folded) an example and how to play. */
export function GameCard({ game, tilt = "left" }: { game: GameMeta; tilt?: "left" | "right" }) {
  const headingId = `game-${game.key}`;
  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        game.className,
        "sticker-card flex flex-col gap-4 p-5 transition-transform duration-200 hover:-translate-y-1 hover:rotate-0",
        tilt === "left" ? "-rotate-1" : "rotate-1",
      )}
    >
      <header className="flex items-center gap-4">
        <span
          aria-hidden
          className="bg-mode-gradient grid size-16 shrink-0 rotate-[-6deg] place-items-center rounded-2xl border-2 border-(--us-ink) text-4xl shadow-[3px_3px_0_0_var(--us-ink)]"
        >
          {game.emoji}
        </span>
        <h3 id={headingId} className="font-heading min-w-0 text-2xl leading-tight font-extrabold">
          {game.name}
        </h3>
      </header>
      <p className="flex flex-wrap gap-1.5 text-sm font-semibold">
        <span className="rounded-full bg-white/10 px-2.5 py-0.5">
          👥 <T text={game.players} />
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-0.5">
          ⏱ <T text={game.duration} />
        </span>
      </p>
      <p className="text-lg">
        <T text={game.pitch} />
      </p>
      <HowToPlay game={game}>
        <figure className="border-mode-gradient mb-3 rounded-2xl p-4">
          <figcaption className="text-muted-foreground mb-1 text-sm font-semibold tracking-wide uppercase">
            <T text={game.example.label} />
          </figcaption>
          {game.example.lines.map((line) => (
            <p key={line} className="text-base">
              <T text={line} />
            </p>
          ))}
        </figure>
      </HowToPlay>
      <Link href={createHref(game.key)} className={cn(buttonVariants({ size: "lg" }), "press-3d w-full")}>
        <T text="Play {name}" vars={{ name: game.name }} />
      </Link>
    </article>
  );
}
