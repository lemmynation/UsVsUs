import { T, useT } from "@/components/i18n/language";
import { Button } from "@/components/ui/button";
import type { GameScreenProps } from "./types";

/** The host's "move on" button, or a waiting note for everyone else. */
export function HostAdvance({
  view,
  act,
  pending,
  label,
  waiting,
}: GameScreenProps & { label: string; /** A sentence with {name} for the host. */ waiting: string }) {
  const t = useT();
  const { room, game, me, players } = view;
  if (!me.isHost) {
    const host = players.find((p) => p.isHost);
    return (
      <p className="bg-card rounded-2xl p-4 text-center text-lg wrap-anywhere" aria-live="polite">
        <T text={waiting} vars={{ name: <strong>{host?.nickname ?? t("the host")}</strong> }} />
      </p>
    );
  }
  return (
    <Button
      size="lg"
      disabled={pending !== null}
      onClick={() => act("advance", `/api/rooms/${room.id}/advance`, { stateVersion: game.stateVersion })}
    >
      {pending === "advance" ? t("One sec…") : label}
    </Button>
  );
}
