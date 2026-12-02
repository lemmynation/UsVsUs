import { english, type Translate } from "@/lib/i18n";
import type { RoomView } from "@/types/room";

/** Name lookups for a view: "You" for the viewer, nickname for everyone else. */
export function playerNames(view: RoomView, t: Translate = english) {
  const nicknameOf = (id: string) => view.players.find((p) => p.id === id)?.nickname ?? t("Someone who left");
  return {
    nicknameOf,
    labelOf: (id: string) => (id === view.me.playerId ? t("You") : nicknameOf(id)),
    partnerOf: (id: string) => view.players.find((p) => p.id !== id) ?? null,
  };
}
