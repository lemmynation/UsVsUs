import { MODE_RULES } from "@/lib/rooms/rules";
import { T } from "@/components/i18n/language";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { LoadingCard } from "@/components/layout/loading-card";
import { PageShell } from "@/components/layout/page-shell";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { HowToPlay } from "@/components/home/game-card";
import { JoinRoomForm } from "@/components/room/join-room-form";
import { StatusCard } from "@/components/room/status-card";
import { audienceFor, gameForExperience } from "@/lib/games";
import { MODE_META } from "@/lib/modes";
import { errorMessage } from "@/lib/rooms/errors";
import { getRoomService } from "@/lib/rooms/server";
import { readSessionHash } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "You're invited — Us vs. Us",
  // Shareable (link previews) but not searchable.
  robots: { index: false, follow: false },
  openGraph: {
    title: "You're invited to play Us vs. Us",
    description: "Tap to join the room from your phone. No app, no sign-up.",
    // Setting openGraph here replaces the inherited one, so name the preview image again.
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Us vs. Us" }],
  },
};

const UNAVAILABLE_COPY: Record<string, { emoji: string; title: string }> = {
  invalid_code: { emoji: "🔤", title: "That code looks off" },
  room_not_found: { emoji: "🔍", title: "Room not found" },
  room_expired: { emoji: "⌛", title: "Room expired" },
  room_closed: { emoji: "🚪", title: "Room closed" },
  room_in_progress: { emoji: "🎬", title: "Game already started" },
  room_full: { emoji: "🪑", title: "Room is full" },
  kicked: { emoji: "👋", title: "You were removed" },
};

export default function JoinRoomPage(props: PageProps<"/join/[code]">) {
  return (
    <PageShell>
      <Wordmark />
      <Suspense fallback={<LoadingCard label="Finding room…" />}>
        <JoinContent params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function JoinContent({ params }: { params: PageProps<"/join/[code]">["params"] }) {
  await connection(); // depends on the visitor's cookie and the current time
  const { code } = await params;
  const info = await getRoomService().getJoinInfo(code, await readSessionHash());

  if (info.kind === "member") redirect(`/room/${info.roomId}`);

  if (info.kind === "unavailable") {
    const copy = UNAVAILABLE_COPY[info.error] ?? { emoji: "🤔", title: "Can't join" };
    return (
      <StatusCard
        emoji={copy.emoji}
        title={copy.title}
        message={errorMessage(info.error)}
        action={{ href: "/join", label: "Try another code" }}
        secondary={{ href: "/", label: "Start your own game" }}
      />
    );
  }

  const { preview } = info;
  const meta = MODE_META[preview.mode];
  const game = gameForExperience(preview.experience);
  const audience = audienceFor(game.key, preview.mode);
  return (
    <div className={cn(meta.className, "flex flex-col gap-6")}>
      <TrackOnMount event="invite_opened" withSource />
      <section className="border-mode-gradient flex flex-col gap-1 rounded-3xl p-5">
        <p className="text-muted-foreground text-base">
          {preview.hostNickname ? (
            <>
              <T
                text="{name} invited you to"
                vars={{ name: <span className="text-foreground font-semibold break-all">{preview.hostNickname}</span> }}
              />
            </>
          ) : (
            <T text="You're invited to" />
          )}
        </p>
        <h1 className="font-heading text-3xl font-extrabold break-words">
          {preview.name ?? `${game.emoji} ${game.name}`}
        </h1>
        <p className="text-muted-foreground text-base">
          {preview.name ? `${game.emoji} ${game.name} · ` : ""}
          <T text={audience.label} /> · {preview.playerCount}/{preview.maxPlayers} <T text="players" /> ·{" "}
          <T text="code" />{" "}
          <span className="text-foreground font-mono font-semibold">{preview.joinCode}</span>
        </p>
        {MODE_RULES[preview.mode].minPlayers < preview.maxPlayers && (
          <p className="text-base font-semibold text-(--us-yellow)">
            <T text="Start with {count} or more players" vars={{ count: MODE_RULES[preview.mode].minPlayers }} />
          </p>
        )}
        <p className="mt-2 text-base">
          <T text={game.pitch} /> <T text="About {duration}." vars={{ duration: <T text={game.duration} /> }} />
        </p>
      </section>
      <JoinRoomForm code={preview.joinCode} />
      <HowToPlay game={game} mode={preview.mode} />
    </div>
  );
}
