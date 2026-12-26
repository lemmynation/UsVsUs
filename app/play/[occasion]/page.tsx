import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { Wordmark } from "@/components/brand/wordmark";
import { FaqList } from "@/components/home/faq-list";
import { HowToPlay } from "@/components/home/game-card";
import { FirstPick } from "@/components/home/first-pick";
import { LandingFx } from "@/components/home/landing-fx";
import { OccasionLinks } from "@/components/home/occasion-links";
import { T } from "@/components/i18n/language";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { CHAOS_CONTENT } from "@/lib/chaos/content";
import { chainReactionsEnabled } from "@/lib/env";
import { BUNDLED_QUESTIONS } from "@/lib/game/questions";
import { createHref, GAMES } from "@/lib/games";
import { occasions, type Occasion } from "@/lib/occasions";
import { jsonLd, occasionStructuredData, pageMetadata } from "@/lib/seo";
import { siteOrigin } from "@/lib/site";
import { cn } from "@/lib/utils";

const findOccasion = (slug: string) => occasions(chainReactionsEnabled()).find((o) => o.slug === slug);

/** Unknown addresses wait for the finished page, so notFound() can still answer 404 (a streamed page is always 200). */
export const ensureStatic = "navigation";
/** The page loads whole rather than behind a placeholder (see OccasionPage), so skip that check in development. */
export const instant = false;

export function generateStaticParams() {
  return occasions(chainReactionsEnabled()).map((o) => ({ occasion: o.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[occasion]">): Promise<Metadata> {
  const occasion = findOccasion((await params).occasion);
  if (!occasion) return {};
  return pageMetadata({
    title: occasion.title,
    description: occasion.description,
    path: `/play/${occasion.slug}`,
  });
}

/**
 * Landing page: one occasion, one button into the right room. Visits carry the link's source.
 * No Suspense around the params on purpose: it would hide the text from crawlers that don't run
 * JavaScript (most AI assistants).
 */
export default async function OccasionPage({ params }: PageProps<"/play/[occasion]">) {
  const occasion = findOccasion((await params).occasion);
  if (!occasion) notFound();
  // Visited pages stay in the document, so every page needs its own ids.
  const moreId = `more-${occasion.slug}`;
  const others = occasions(chainReactionsEnabled()).filter((o) => o !== occasion);

  return (
    <PageShell className="gap-8 [@media(max-height:740px)]:gap-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(occasionStructuredData(siteOrigin(), occasion)) }}
      />
      <TrackOnMount event="landing_view" withSource />
      <LandingFx />
      <Wordmark className="self-start" />

      <section className="flex flex-col items-center gap-5 text-center [@media(max-height:740px)]:gap-3">
        <h1 className="font-heading text-3xl leading-tight font-extrabold text-balance [@media(max-height:740px)]:text-2xl">
          {occasion.emoji} <T text={occasion.headline} />
        </h1>
        <p className="text-muted-foreground text-lg [@media(max-height:620px)]:order-last [@media(max-height:740px)]:text-base">
          <T text={occasion.pitch} />
        </p>
        {/* The demo plays a quiz round, so the drawing game goes without. */}
        {occasion.game === "quiz" && <FirstPick slug={occasion.slug} />}
        <Link
          href={createHref(occasion.game, occasion.mode)}
          className={cn(buttonVariants({ size: "lg" }), "press-3d w-full text-xl")}
        >
          <T text="Start a game" /> 🎲
        </Link>
      </section>

      <ul className="flex flex-col gap-3 text-base">
        {occasion.points.map((point) => (
          <li key={point} className="bg-card rounded-2xl p-4 font-semibold">
            <T text={point} />
          </li>
        ))}
      </ul>

      <HowToPlay game={GAMES[occasion.game]} mode={occasion.mode} open />
      <Samples occasion={occasion} />
      <FaqList items={occasion.faq} />

      <nav aria-labelledby={moreId} className="flex flex-col gap-3">
        <h2 id={moreId} className="font-heading text-xl font-extrabold">
          <T text="More ways to play" />
        </h2>
        <OccasionLinks links={others.map(({ slug, emoji, title }) => ({ slug, emoji, title }))} />
        <div className="text-muted-foreground flex justify-center gap-6 text-sm">
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
            <T text="All games" />
          </Link>
          <Link href="/teams" className="inline-flex min-h-11 items-center underline underline-offset-4">
            <T text="For teams" />
          </Link>
        </div>
      </nav>
    </PageShell>
  );
}

const FREE_QUESTIONS = BUNDLED_QUESTIONS.filter((q) => q.active !== false && !q.pack);

/** What the game really asks: free questions, or the drawing game's mutation cards. */
function Samples({ occasion }: { occasion: Occasion }) {
  const chaos = occasion.game === "chaos";
  const headingId = `samples-${occasion.slug}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="font-heading text-xl font-extrabold">
        {chaos ? <T text="Changes to watch out for" /> : <T text="Sample questions" />}
      </h2>
      <p className="text-muted-foreground text-base">
        {chaos ? (
          <T
            text="There are {n} secret changes in the game. Here are a few."
            vars={{ n: CHAOS_CONTENT.mutations.length }}
          />
        ) : (
          <T text="There are {n} free questions in the game. Here are a few." vars={{ n: FREE_QUESTIONS.length }} />
        )}
      </p>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-base">
        {chaos
          ? CHAOS_CONTENT.mutations.slice(0, 12).map((card) => (
              <li key={card.id}>
                <T text={card.label} />
              </li>
            ))
          : occasion.questions
              .flatMap((id) => FREE_QUESTIONS.find((q) => q.id === id) ?? [])
              .map((q) => (
                <li key={q.id}>
                  <T text={q.prompt} vars={{ name: "Ana" }} />
                  {/* This or That's options are already in its question. */}
                  {q.gameType === "mind_reader" && (
                    <span className="text-muted-foreground block text-sm">
                      {q.options.map((option, i) => (
                        <span key={option.id}>
                          {i > 0 && " · "}
                          <T text={option.label} />
                        </span>
                      ))}
                    </span>
                  )}
                </li>
              ))}
      </ul>
    </section>
  );
}
