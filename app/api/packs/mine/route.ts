import { NextResponse, type NextRequest } from "next/server";
import { apiError, isRateLimited } from "@/lib/api";
import { getPremiumService } from "@/lib/premium/server";
import { readSessionHash } from "@/lib/session";

/** "My packs": the packs this phone owns, with their restore codes. Only the owning session can read them. */
export async function GET(request: NextRequest) {
  const sessionHash = await readSessionHash();
  if (isRateLimited(request, "roomState", sessionHash)) return apiError("rate_limited");
  const packs = sessionHash ? await getPremiumService().ownedPacks(sessionHash) : [];
  return NextResponse.json({ packs }, { headers: { "Cache-Control": "no-store" } });
}
