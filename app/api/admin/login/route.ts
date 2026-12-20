import { NextResponse } from "next/server";
import { readFormValue } from "@/lib/request-body";
import { adminToken, logInAdmin } from "@/lib/admin";
import { isRateLimitedShared } from "@/lib/api";

/** Plain form post from /admin/metrics, so it works without JavaScript. */
export async function POST(request: Request) {
  if (!adminToken()) return new NextResponse(null, { status: 404 });
  const back = (query = "") => NextResponse.redirect(new URL(`/admin/metrics${query}`, request.url), 303);
  if (await isRateLimitedShared(request, "adminLogin")) return back("?login=slow");

  const attempt = await readFormValue(request, "token");
  return attempt && attempt.length <= 500 && (await logInAdmin(attempt)) ? back() : back("?login=wrong");
}
