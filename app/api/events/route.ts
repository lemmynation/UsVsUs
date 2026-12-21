import { cookies } from "next/headers";
import { CONSENT_COOKIE } from "@/lib/analytics/preferences";
import { NextResponse } from "next/server";
import { z } from "zod";
import { clientProperties } from "@/lib/analytics/client-properties";
import { CLIENT_EVENTS } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/server";
import { apiError, isRateLimited, parseBody } from "@/lib/api";
import { readSessionHash } from "@/lib/session";

const bodySchema = z.object({
  eventId: z.uuidv4().optional(),
  name: z.enum(CLIENT_EVENTS),
  roomId: z.uuid().nullish(),
  properties: z.unknown().optional(),
});

export async function POST(request: Request) {
  const sessionHash = await readSessionHash();
  if (isRateLimited(request, "events", sessionHash)) return apiError("rate_limited");
  const body = await parseBody(request, bodySchema);
  if (!body) return apiError("invalid_input");

  if (
    body.name !== "connection_restored" &&
    ((await cookies()).get(CONSENT_COOKIE)?.value !== "allow" ||
      request.headers.get("sec-gpc") === "1" ||
      request.headers.get("dnt") === "1")
  )
    return new NextResponse(null, { status: 204 });
  const properties = clientProperties(body.name, body.properties);
  if (!properties) return apiError("invalid_input");
  await track(body.name, { sessionHash, roomId: body.roomId, properties, eventId: body.eventId });
  return new NextResponse(null, { status: 204 });
}
