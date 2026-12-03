import { T } from "@/components/i18n/language";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { PageShell } from "@/components/layout/page-shell";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { GameCard } from "@/components/home/game-card";
import { HeroDemo } from "@/components/home/hero-demo";
import { LandingFx } from "@/components/home/landing-fx";
import { VersusBackdrop } from "@/components/home/versus-backdrop";
import { JoinCodeForm } from "@/components/room/join-code-form";
import { chainReactionsEnabled } from "@/lib/env";
import { createHref, GAMES } from "@/lib/games";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  return (
    <PageShell className="gap-10">
      <TrackOnMount event="landing_view" withSource />
      <VersusBackdrop />
      <LandingFx />

      <section className="flex flex-col items-center gap-5 pt-4 text-center">
        <h1>
          <Wordmark size="lg" />
        </h1>
        <p className="font-heading text-3xl leading-tight font-extrabold text-balance">
          <T
            text="How well do you {really} know your people?"
            vars={{
              really: (
                <span className="text-(--us-yellow)">
                  <T text="really" />
                </span>
              ),
            }}
          />
        </p>
        <HeroDemo />
        {/* Straight into Mind Match's "Who's playing?": one tap from the home page to choosing a room. */}
        <Link href={createHref("quiz")} className={cn(buttonVariants({ size: "lg" }), "press-3d w-full text-xl")}>
          <T text="Start a game" /> 🎲
        </Link>
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-base font-semibold">
          <span>
            📲 <T text="Friends join with a link" />
          </span>
          <span aria-hidden className="text-muted-foreground">
            ·
          </span>
          <span>
            <T text="No app to install" />
          </span>
        </p>
      </section>

      <section aria-labelledby="join-heading" className="flex flex-col gap-3">
        <h2 id="join-heading" className="font-heading text-xl font-extrabold">
          <T text="Got a code from a friend?" />
        </h2>
        <JoinCodeForm compact />
      </section>

      <section id="games" aria-labelledby="games-heading" className="flex scroll-mt-6 flex-col gap-6">
        <h2 id="games-heading" className="font-heading text-3xl font-extrabold">
          <T
            text="Pick your {game}"
            vars={{
              game: (
                <span className="text-(--us-pink)">
                  <T text="game" />
                </span>
              ),
            }}
          />
        </h2>
        <GameCard game={GAMES.quiz} tilt="left" />
        {/* Mutation Machine only exists where its feature flag is on. */}
        {chainReactionsEnabled() && <GameCard game={GAMES.chaos} tilt="right" />}
      </section>

      <footer className="text-muted-foreground mt-auto flex justify-center gap-6 text-sm">
        <Link href="/teams" className="inline-flex min-h-11 items-center underline underline-offset-4">
          <T text="For teams" />
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center underline underline-offset-4">
          <T text="Terms" />
        </Link>
        <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">
          <T text="Privacy" />
        </Link>
      </footer>
    </PageShell>
  );
}
