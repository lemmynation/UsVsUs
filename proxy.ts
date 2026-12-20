import { NextResponse, type NextRequest } from "next/server";
import { DRAWING_LIMIT, FORM_LIMIT, JSON_LIMIT, exceedsLimit } from "@/lib/request-body";
import { isCrossSiteWrite } from "@/lib/same-origin";

/** Only API writes from our own pages get through (see lib/same-origin.ts). */
export function proxy(request: NextRequest) {
  if (isCrossSiteWrite(request.method, request.headers, request.nextUrl.origin)) {
    return NextResponse.json({ error: "forbidden", message: "Something went wrong." }, { status: 403 });
  }
  const path = request.nextUrl.pathname;
  const limit = path.endsWith("/chaos/submit") ? DRAWING_LIMIT : path === "/api/admin/login" ? FORM_LIMIT : JSON_LIMIT;
  if (exceedsLimit(request.headers, limit)) {
    const error = limit === DRAWING_LIMIT ? "artifact_too_large" : "payload_too_large";
    return NextResponse.json({ error, message: "Request too large." }, { status: 413 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
