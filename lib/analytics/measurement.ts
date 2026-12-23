import type { Mode } from "@/types/room";
import { campaignFields } from "./campaign";
import { clearGoogleCookies, preference, touches } from "./preferences";

type MeasurementEvent =
  | "support_kofi_click"
  | "page_view"
  | "create_game_click"
  | "game_created"
  | "join_game_click"
  | "game_joined"
  | "game_started"
  | "game_completed"
  | "game_abandoned"
  | "play_again"
  | "returning_host"
  | "share"
  | "invite_link_copied"
  | "invite_opened"
  | "premium_viewed"
  | "premium_interest";
type Parameters = {
  placement?: "home" | "quiz_results" | "chaos_results";
  game_mode?: Mode;
  player_role?: "host" | "guest";
  player_count?: number;
  share_method?: "native" | "copy";
  premium_pack_type?: "standard" | "coming_soon";
};
export type GameTransition = "game_started" | "game_completed" | "play_again" | "game_abandoned";
// Reserved integration contracts. Neither event can be dispatched by measure().
export type CommerceContract = {
  currency: "PHP";
  value: number;
  items: { item_id: string; quantity: 1; price: number }[];
} & ({ event: "purchase"; transaction_id: string } | { event: "begin_checkout" });

const debug = process.env.NEXT_PUBLIC_GA4_DEBUG === "true";
function measurementId() {
  const prod = process.env.NEXT_PUBLIC_VERCEL_ENV === "production" && location.hostname === "playusvsus.com";
  if (!prod && process.env.NEXT_PUBLIC_GA4_DEBUG_ID === process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID) return undefined;
  const id = prod ? process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID : debug ? process.env.NEXT_PUBLIC_GA4_DEBUG_ID : "";
  return id && /^G-[A-Z0-9]+$/.test(id) ? id : undefined;
}

export function reportPath(path: string) {
  if (/^\/room\/[^/]+$/.test(path)) return "/room";
  if (/^\/join\/[^/]+$/.test(path)) return "/join/invite";
  if (
    [
      "/",
      "/create",
      "/join",
      "/packs",
      "/terms",
      "/privacy",
      "/support",
      "/refund",
      "/premium",
      "/teams",
      "/play/couples",
      "/play/long-distance",
      "/play/best-friends",
      "/play/most-likely-to",
      "/play/this-or-that",
      "/play/drawing-game",
      "/play/barkada",
      "/play/family",
      "/play/christmas-party",
    ].includes(path)
  )
    return path;
  return null;
}

type Hit = { name: MeasurementEvent; params: Record<string, string | number | boolean> };
type TagFrame = Window & { dataLayer: IArguments[]; gtag: (...args: unknown[]) => void };
let frame: HTMLIFrameElement | undefined;
let tag: TagFrame | undefined;
let queue: Hit[] = [];
let previousPage = "";
let currentPage = "";
let lastPath = "";
export function stopMeasurement() {
  frame?.remove();
  frame = undefined;
  tag = undefined;
  queue = [];
  previousPage = "";
  currentPage = "";
  lastPath = "";
}

function deliver(hit: Hit, id: string) {
  if (tag) {
    const { page_location, page_referrer, page_title } = hit.params;
    tag.gtag("set", { page_location, page_referrer, page_title });
    tag.gtag("event", hit.name, hit.params);
    return;
  }
  if (queue.length < 80) queue.push(hit);
  if (frame) return;
  // Run the Google tag in a static document. Its URL, referrer, title, links and forms
  // cannot accidentally expose the embedding game's nickname, room, query or share text.
  const element = document.createElement("iframe");
  frame = element;
  element.hidden = true;
  element.title = "Optional analytics";
  element.referrerPolicy = "no-referrer";
  element.src = "/analytics-frame.html";
  element.onload = () => {
    try {
      if (preference() !== "allow" || frame !== element) return;
      clearGoogleCookies("legacy");
      const w = element.contentWindow as TagFrame;
      w.dataLayer = [];
      // The Google tag queue consumes Arguments objects.
      w.gtag = function () {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer.push(arguments);
      };
      w.gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      // Apply defaults before the destination initializes. The real tag can
      // send a frame page view before processing its per-stream config.
      const privacy = {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_domain: "none",
        cookie_expires: 180 * 86400,
      };
      w.gtag("set", privacy);
      w.gtag("js", new Date());
      const campaign = Object.fromEntries(
        Object.entries(queue[0].params).filter(([key]) => key.startsWith("campaign_")),
      );
      w.gtag("config", id, {
        ...campaign,
        ...privacy,
        page_location: queue[0].params.page_location,
        page_title: queue[0].params.page_title,
        page_referrer: queue[0].params.page_referrer,
      });
      const script = w.document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      script.onload = () => {
        if (frame !== element || preference() !== "allow") return;
        tag = w;
        const pending = queue;
        queue = [];
        for (const item of pending) deliver(item, id);
      };
      w.document.head.append(script);
    } catch {
      stopMeasurement();
    }
  };
  document.body.append(element);
}

export function measure(name: MeasurementEvent, params: Parameters = {}, onceKey?: string) {
  try {
    const path = reportPath(location.pathname);
    if (!path || preference() !== "allow") return;
    const { first, session } = touches();
    const id = measurementId();
    if (!id) return;
    if (onceKey) {
      const key = "uvu:measure:" + name + ":" + onceKey;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    }
    const origin = "https://playusvsus.com";
    const data: Hit["params"] = {
      page_location: origin + path,
      page_referrer: previousPage,
      page_title: "UsVsUs " + path,
      ...(debug && location.hostname !== "playusvsus.com" && { debug_mode: true }),
    };
    if (
      name === "support_kofi_click" &&
      params.placement &&
      ["home", "quiz_results", "chaos_results"].includes(params.placement)
    )
      data.placement = params.placement;
    if (params.game_mode && ["couple", "friends", "circle"].includes(params.game_mode))
      data.game_mode = params.game_mode;
    if (params.player_role === "host" || params.player_role === "guest") data.player_role = params.player_role;
    if (Number.isInteger(params.player_count) && params.player_count! >= 1 && params.player_count! <= 10)
      data.player_count = params.player_count!;
    if (params.share_method === "native" || params.share_method === "copy") data.share_method = params.share_method;
    if (params.premium_pack_type === "standard" || params.premium_pack_type === "coming_soon")
      data.premium_pack_type = params.premium_pack_type;
    for (const k of campaignFields) {
      if (first[k]) data["first_" + k] = first[k]!;
      if (session[k]) {
        data["session_" + k] = session[k]!;
        if (session.source !== "direct") data["campaign_" + (k === "campaign" ? "name" : k)] = session[k]!;
      }
    }
    deliver({ name, params: data }, id);
  } catch {
    /* Optional measurement must never interrupt a game action. */
  }
}

export function visit(path: string) {
  if (preference() !== "allow" || path === lastPath) return;
  if (!reportPath(location.pathname)) {
    stopMeasurement();
    return;
  }
  lastPath = path;
  previousPage = currentPage;
  const safePath = reportPath(location.pathname);
  currentPage = safePath ? "https://playusvsus.com" + safePath : "";
  measure("page_view");
}
