import { NextResponse } from "next/server";
import { timed } from "@/lib/timing";
import { z } from "zod";
import { sourceProperties, track } from "@/lib/analytics/server";
import { apiError, isRateLimitedShared, parseBody } from "@/lib/api";
import { notifyRoomChanged } from "@/lib/realtime/server";
import { activePlayers, MODE_RULES } from "@/lib/rooms/rules";
import { getRoomService, getRoomStore } from "@/lib/rooms/server";
import { getOrCreateSessionHash } from "@/lib/session";

const bodySchema = z.object({
  code: z.string().max(20),
  nickname: z.string().max(200),
});

async function handlePOST(request: Request) {
  if (await isRateLimitedShared(request, "joinRoom")) return apiError("rate_limited");
  const body = await parseBody(request, bodySchema);
  if (!body) return apiError("invalid_input");

  const sessionHash = await getOrCreateSessionHash();
  const result = await getRoomService().joinRoom({ ...body, sessionHash });
  if (!result.ok) {
    await track("join_failed", { sessionHash, properties: { reason: result.error } });
    return apiError(result.error);
  }

  const { roomId, alreadyMember } = result.value;
  if (!alreadyMember) {
    const room = result.value.joinedRoom;
    // Observe the committed roster, including concurrent joins. Count eligible rooms distinctly.
    const players = await getRoomStore()
      .listPlayers(roomId)
      .catch(() => null);
    const playerCount = players && activePlayers(players).length;
    const properties = {
      ...(await sourceProperties()),
      ...room,
      ...(room &&
        playerCount !== null && {
          playerCount,
          eligible: playerCount >= MODE_RULES[room.mode].minPlayers,
        }),
    };
    await Promise.all([notifyRoomChanged(roomId), track("player_joined", { sessionHash, roomId, properties })]);
  }
  return NextResponse.json({ roomId, alreadyMember });
}

export const POST = timed("join_room", handlePOST);
