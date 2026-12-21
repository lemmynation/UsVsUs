import { measure } from "@/lib/analytics/measurement";
import { preference, rememberVisit } from "@/lib/analytics/preferences";
import { errorMessage } from "@/lib/rooms/errors";
import type { ClientEventName } from "@/lib/analytics/events";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** POST/GET JSON to our own API and turn error responses into ApiError with friendly copy. */
export async function apiFetch<T>(
  path: string,
  init?: { method?: "GET" | "POST" | "DELETE"; body?: unknown; readTimeoutMs?: number },
): Promise<T> {
  // Bound room synchronization, including body reads. Never replay a mutation.
  const controller = init?.readTimeoutMs && (!init.method || init.method === "GET") ? new AbortController() : null;
  const deadline = controller ? setTimeout(() => controller.abort(), init?.readTimeoutMs) : undefined;
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: controller?.signal,
    });
    if (res.ok) return (res.status === 204 ? null : await res.json()) as T;
    if (controller && res.status >= 500) throw new ApiError("network", errorMessage("network"));

    const data = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
    const code = data?.error ?? "unknown";
    throw new ApiError(code, data?.message ?? errorMessage(code));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("network", "You seem to be offline. Check your connection and try again.");
  } finally {
    clearTimeout(deadline);
  }
}

export function trackClient(
  name: ClientEventName,
  properties?: Record<string, string | number | boolean>,
  roomId?: string,
) {
  if (name !== "connection_restored" && preference() !== "allow") return;
  rememberVisit();
  if (name === "invite_opened") measure("invite_opened", {}, location.pathname);
  if (name === "premium_pack_viewed")
    measure("premium_viewed", { premium_pack_type: properties?.comingSoon ? "coming_soon" : "standard" }, roomId);
  if (name === "premium_interest" || name === "premium_price_interest")
    measure("premium_interest", { premium_pack_type: "coming_soon" }, roomId + ":" + properties?.pack);
  if (name === "invite_shared" || name === "wrapped_shared") {
    const method = properties?.method === "dare" ? properties.share_method : properties?.method;
    if (method === "copy" || method === "native" || method === "share") {
      measure("share", { share_method: method === "share" ? "native" : method });
      if (name === "invite_shared" && method === "copy") measure("invite_link_copied", { share_method: "copy" });
    }
  }
  void fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, properties, roomId, eventId: globalThis.crypto?.randomUUID?.() }),
    keepalive: true,
  }).catch(() => {});
}
