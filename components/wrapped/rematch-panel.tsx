"use client";

import { T, useT } from "@/components/i18n/language";
import { Button } from "@/components/ui/button";
import type { GameAction } from "@/components/game/types";
import type { RoomView } from "@/types/room";

/**
 * One-tap Rematch (engagement phase): the host takes the whole group back to this
 * room's lobby, no new invites. Everyone else sees who they're waiting on.
 */
export function RematchPanel({ view, act, pending }: { view: RoomView; act: GameAction; pending: string | null }) {
  const t = useT();
  const host = view.players.find((p) => p.isHost);
  if (view.me.isHost) {
    return (
      <Button
        size="lg"
        // The mode gradient sets it apart from the pink share buttons: this is the next step.
        className="bg-mode-gradient w-full text-[oklch(0.18_0.04_300)] hover:opacity-90"
        disabled={pending !== null}
        onClick={() => void act("rematch", `/api/rooms/${view.room.id}/rematch`)}
      >
        {pending === "rematch" ? t("Getting everyone back…") : t("🔁 Rematch with this crew")}
      </Button>
    );
  }
  return (
    <p role="status" className="text-muted-foreground text-center text-base">
      {host ? (
        <T
          text="Waiting for {name} to start a rematch…"
          vars={{ name: <span className="text-foreground font-semibold">{host.nickname}</span> }}
        />
      ) : (
        t("Waiting for the host to start a rematch…")
      )}
    </p>
  );
}
