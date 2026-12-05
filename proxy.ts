import { NextResponse, type NextRequest } from "next/server";
import { isCrossSiteWrite } from "@/lib/same-origin";

/** Only API writes from our own pages get through (see lib/same-origin.ts). */
export function proxy(request: NextRequest) {
  if (isCrossSiteWrite(request.method, request.headers, request.nextUrl.host)) {
    return NextResponse.json({ error: "forbidden", message: "Something went wrong." }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
