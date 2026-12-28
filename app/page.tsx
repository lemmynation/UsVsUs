import { SupportLink } from "@/components/support-link";
import { T } from "@/components/i18n/language";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { PageShell } from "@/components/layout/page-shell";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { FaqList } from "@/components/home/faq-list";
import { GameCard } from "@/components/home/game-card";
import { HeroDemo } from "@/components/home/hero-demo";
import { LandingFx } from "@/components/home/landing-fx";
import { OccasionLinks } from "@/components/home/occasion-links";
import { VersusBackdrop } from "@/components/home/versus-backdrop";
import { CONTACT_EMAIL } from "@/components/legal/legal-page";
import { JoinCodeForm } from "@/components/room/join-code-form";
import { chainReactionsEnabled } from "@/lib/env";
import { faqItems } from "@/lib/faq";
import { createHref, GAMES } from "@/lib/games";
import { homeStructuredData, jsonLd } from "@/lib/seo";
import { occasions } from "@/lib/occasions";
import { siteOrigin } from "@/lib/site";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function LandingPage() {
  const chaos = chainReactionsEnabled();
  const faq = faqItems(chaos);
  const structuredData = homeStructuredData(
    siteOrigin(),
    chaos ? [GAMES.quiz, GAMES.chaos] : [GAMES.quiz],
    faq,
    CONTACT_EMAIL,
  );

  return (
    <PageShell className="gap-10">
      {/* What search engines and AI assistants read about the game: the site, both games, the FAQ below. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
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
        <p className="text-muted-foreground text-lg text-balance">
          <T text="A free party game for couples, friends and family" />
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
        {chaos && <GameCard game={GAMES.chaos} tilt="right" />}
      </section>

      <nav aria-labelledby="occasions-heading" className="flex flex-col gap-3">
        <h2 id="occasions-heading" className="font-heading text-xl font-extrabold">
          <T text="Find a game for your group" />
        </h2>
        <OccasionLinks links={occasions(chaos).map(({ slug, emoji, title }) => ({ slug, emoji, title }))} />
      </nav>

      <FaqList items={faq} />

      <section
        aria-labelledby="support-heading"
        className="bg-card flex flex-col gap-3 rounded-3xl border border-(--us-pink)/30 p-5 text-center"
      >
        <h2 id="support-heading" className="font-heading text-2xl font-extrabold text-(--us-yellow)">
          <T text="Enjoying USVSUS?" />
        </h2>
        <p className="text-pretty">
          <T text="Help us keep USVSUS free, create exciting new game modes, and bring more fun to your game nights. Every bit of support helps us continue building and improving the game." />
        </p>
        <SupportLink placement="home" />
        <p className="text-muted-foreground text-sm text-balance">
          <T text="Completely optional. Thank you for playing and supporting independent game development!" />
        </p>
      </section>

      <p className="text-muted-foreground mx-auto max-w-sm text-center text-sm">
        Us vs. Us is owned and operated by XWATERLEMON SOFTWARE DEVELOPMENT SERVICE.{" "}
        <Link href="/premium" className="underline underline-offset-4">
          See planned pricing
        </Link>
      </p>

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
