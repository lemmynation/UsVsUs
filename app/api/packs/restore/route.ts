import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { track } from "@/lib/analytics/server";
import { apiError, isRateLimitedShared, parseBody } from "@/lib/api";
import { getPremiumService } from "@/lib/premium/server";
import { getOrCreateSessionHash } from "@/lib/session";

// Codes are shown with dashes; people may paste them with spaces or in capitals.
const bodySchema = z.object({
  code: z
    .string()
    .max(60)
    .transform((s) => s.trim().toLowerCase())
    .pipe(z.uuidv4()),
});

/** Restores a bought pack on this phone with its restore code (the purchase's payment id). */
export async function POST(request: NextRequest) {
  // The network budget must hold even before a browser accepts its first cookie.
  if (await isRateLimitedShared(request, "restorePack")) return apiError("rate_limited");
  const body = await parseBody(request, bodySchema);
  if (!body) return apiError("restore_not_found");

  const sessionHash = await getOrCreateSessionHash();
  const outcome = await getPremiumService().restore(body.code, sessionHash);
  if (outcome === "not_found") return apiError("restore_not_found");
  if (outcome === "limit") return apiError("restore_limit");
  if (outcome === "restored") await track("pack_restored", { sessionHash });
  return NextResponse.json({ outcome }, { headers: { "Cache-Control": "no-store" } });
}
