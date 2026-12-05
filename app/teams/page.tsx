import type { Metadata } from "next";
import Link from "next/link";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { Wordmark } from "@/components/brand/wordmark";
import { T } from "@/components/i18n/language";
import { ContactEmail } from "@/components/legal/legal-page";
import { PageShell } from "@/components/layout/page-shell";
import { InquiryButton } from "@/components/teams/inquiry-button";
import { msg } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "For teams — Us vs. Us",
  description: "A party game for team-building, Christmas parties and events. Everyone plays on their own phone.",
  alternates: { canonical: "/teams" },
  // Without its own openGraph the page would share the home page's preview text.
  openGraph: {
    title: "Us vs. Us for teams",
    description: "A party game for team-building, Christmas parties and events. Everyone plays on their own phone.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Us vs. Us" }],
  },
};

// Only claim what the product does today: rooms hold up to 10 (MODE_RULES.circle); bigger groups use several rooms.
const POINTS = [
  msg("Everyone plays on their own phone. No app, no sign-up."),
  msg("Up to 10 people per room. Bigger group? Run a few rooms side by side."),
  msg("We help you set it up and unlock the extra packs for your event."),
];

export default function TeamsPage() {
  return (
    <PageShell className="gap-8">
      <TrackOnMount event="teams_view" withSource />
      <Wordmark className="self-start" />

      <section className="flex flex-col gap-3">
        <h1 className="font-heading text-3xl leading-tight font-extrabold text-balance">
          <T text="Game night for your team" />
        </h1>
        <p className="text-muted-foreground text-lg">
          <T text="Team-building, Christmas parties, org events: find out how well your people really know each other." />
        </p>
      </section>

      <ul className="flex flex-col gap-3 text-base">
        {POINTS.map((point) => (
          <li key={point} className="bg-card rounded-2xl p-4 font-semibold">
            <T text={point} />
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-3">
        <InquiryButton />
        <p className="text-muted-foreground text-center text-sm">
          <T text="Or write to {email}" vars={{ email: <ContactEmail /> }} />
        </p>
      </section>

      <Link
        href="/"
        className="text-primary inline-flex min-h-11 items-center self-center font-medium underline underline-offset-4"
      >
        <T text="Back to the game" />
      </Link>
    </PageShell>
  );
}
