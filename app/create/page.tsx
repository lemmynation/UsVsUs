import { T } from "@/components/i18n/language";
import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { HowToPlay } from "@/components/home/game-card";
import { LoadingCard } from "@/components/layout/loading-card";
import { PageShell } from "@/components/layout/page-shell";
import { CreateRoomForm } from "@/components/room/create-room-form";
import { ModePicker } from "@/components/room/mode-card";
import { chainReactionsEnabled } from "@/lib/env";
import { createHref, GAMES, type GameKey } from "@/lib/games";
import { MODE_META } from "@/lib/modes";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "Start a game — Us vs. Us",
  description:
    "Open a free room, share the link, and play on your own phones. For couples, two friends or a group of 3–10.",
  path: "/create",
});

export default function CreatePage(props: PageProps<"/create">) {
  return (
    <PageShell>
      <Wordmark />
      <Suspense fallback={<LoadingCard />}>
        <CreateContent searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}

const backLink =
  "text-muted-foreground inline-flex min-h-11 w-fit items-center text-base underline-offset-4 hover:underline";

async function CreateContent({ searchParams }: { searchParams: PageProps<"/create">["searchParams"] }) {
  const { mode: rawMode, game: rawGame } = await searchParams;
  // Mutation Machine only exists where its feature flag is on; anything else is Mind Match.
  const key: GameKey = rawGame === "chaos" && chainReactionsEnabled() ? "chaos" : "quiz";
  const game = GAMES[key];
  const audience = game.audiences.find((a) => a.mode === rawMode);

  if (!audience) {
    return (
      <div className={cn(game.className, "flex flex-col gap-6")}>
        <Link href="/" className={backLink}>
          ← <T text="All games" />
        </Link>
        <div className="flex flex-col gap-2">
          <span className="bg-mode-gradient w-fit rounded-full px-3 py-1 text-sm font-semibold text-[oklch(0.18_0.04_300)]">
            {game.emoji} {game.name} · ⏱ <T text={game.duration} />
          </span>
          <h1 className="font-heading text-4xl font-extrabold">
            <T text="Who's playing?" />
          </h1>
          <p className="text-muted-foreground text-lg">
            <T text={game.pitch} />
          </p>
        </div>
        <ModePicker game={key} />
        <HowToPlay game={game} />
      </div>
    );
  }

  return (
    <div className={cn(MODE_META[audience.mode].className, "flex flex-col gap-6")}>
      <Link href={createHref(key)} className={backLink}>
        ← <T text="Change who's playing" />
      </Link>
      <div className="flex flex-col gap-2">
        <span className="bg-mode-gradient w-fit rounded-full px-3 py-1 text-sm font-semibold text-[oklch(0.18_0.04_300)]">
          {game.emoji} {game.name} · <T text={audience.label} /> · <T text={audience.players} />
        </span>
        <h1 className="font-heading text-4xl font-extrabold">
          <T text="Create your room" />
        </h1>
        <p className="text-muted-foreground text-lg">
          <T text="You'll get a link to share once it's ready." />{" "}
          <T text="About {duration}." vars={{ duration: <T text={game.duration} /> }} />
        </p>
      </div>
      <CreateRoomForm mode={audience.mode} experience={game.experience} label={audience.label} />
      <HowToPlay game={game} mode={audience.mode} />
    </div>
  );
}
