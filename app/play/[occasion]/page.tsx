import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingCard } from "@/components/layout/loading-card";
import { notFound } from "next/navigation";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { Wordmark } from "@/components/brand/wordmark";
import { HeroDemo } from "@/components/home/hero-demo";
import { LandingFx } from "@/components/home/landing-fx";
import { T } from "@/components/i18n/language";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { createHref } from "@/lib/games";
import { findOccasion, OCCASIONS } from "@/lib/occasions";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return OCCASIONS.map((o) => ({ occasion: o.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[occasion]">): Promise<Metadata> {
  const occasion = findOccasion((await params).occasion);
  if (!occasion) return {};
  return {
    title: occasion.title,
    description: occasion.description,
    alternates: { canonical: `/play/${occasion.slug}` },
    openGraph: {
      title: occasion.title,
      description: occasion.description,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Us vs. Us" }],
    },
  };
}

/** Campaign landing page: one occasion, one button into the right room. Visits carry the link's source. */
export default function OccasionPage(props: PageProps<"/play/[occasion]">) {
  return (
    <Suspense fallback={<LoadingCard label="Opening game…" />}>
      <OccasionContent {...props} />
    </Suspense>
  );
}

async function OccasionContent({ params }: PageProps<"/play/[occasion]">) {
  const occasion = findOccasion((await params).occasion);
  if (!occasion) notFound();

  return (
    <PageShell className="gap-8">
      <TrackOnMount event="landing_view" withSource />
      <LandingFx />
      <Wordmark className="self-start" />

      <section className="flex flex-col items-center gap-5 text-center">
        <h1 className="font-heading text-3xl leading-tight font-extrabold text-balance">
          {occasion.emoji} <T text={occasion.headline} />
        </h1>
        <p className="text-muted-foreground text-lg">
          <T text={occasion.pitch} />
        </p>
        <HeroDemo />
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

      <nav className="text-muted-foreground flex justify-center gap-6 text-sm">
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          <T text="All games" />
        </Link>
        <Link href="/teams" className="inline-flex min-h-11 items-center underline underline-offset-4">
          <T text="For teams" />
        </Link>
      </nav>
    </PageShell>
  );
}
