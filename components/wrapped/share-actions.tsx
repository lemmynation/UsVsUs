"use client";

import { useLanguage, useT } from "@/components/i18n/language";
import { english, type Translate } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { withTags } from "@/lib/analytics/attribution";
import { trackClient } from "@/lib/client-api";
import { createHref, type GameKey } from "@/lib/games";
import { cn } from "@/lib/utils";
import type { Mode } from "@/types/room";

const FILE_NAME = "us-vs-us-wrapped.png";

const noSubscribe = () => () => {};
let shareSupport: boolean | undefined;
function browserCanShareFiles(): boolean {
  shareSupport ??=
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [new File([""], FILE_NAME, { type: "image/png" })] });
  return shareSupport;
}

/** The line that goes with a shared result: a dare, so whoever sees it wants to try. */
export function dareText(mode: Mode, usScore: number | null | undefined, t: Translate = english): string {
  if (mode === "circle") return t("Our barkada just played Us vs. Us 😂 Think your group knows each other better?");
  if (usScore !== null && usScore !== undefined) {
    return t("We scored {score}/100 on Us vs. Us. Think you two know each other better? 👀", { score: usScore });
  }
  return t("We just played Us vs. Us. How well do you really know your people? 👀");
}

/**
 * Sharing, in order of how much it brings people back: the 1080×1920 card through the share
 * sheet (with a link), a "dare" with just the link (works everywhere, copies on desktop), and
 * saving the image. Every link is tagged so arrivals show up on the dashboard.
 * "New room" starts over elsewhere (Rematch keeps the group).
 */
export function ShareActions({
  roomId,
  mode,
  game = "quiz",
  usScore,
}: {
  roomId: string;
  mode: Mode;
  game?: GameKey;
  usScore?: number | null;
}) {
  const t = useT();
  const imageUrl = `/api/rooms/${roomId}/wrapped/image?lang=${useLanguage()}`;
  // The server render can't know what the browser supports, so it starts as "save only".
  const canShareFiles = useSyncExternalStore(noSubscribe, browserCanShareFiles, () => false);
  const canShareLinks = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
  // The card is fetched ahead of time: Safari only opens the share sheet straight
  // from a tap, and waiting on a download first uses up that permission.
  const [card, setCard] = useState<File | "failed" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!canShareFiles) return;
    let cancelled = false;
    fetch(imageUrl)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`image ${res.status}`))))
      .then((blob) => !cancelled && setCard(new File([blob], FILE_NAME, { type: "image/png" })))
      .catch(() => !cancelled && setCard("failed")); // "Save image" still works
    return () => {
      cancelled = true;
    };
  }, [canShareFiles, imageUrl]);

  const link = (medium: string) => withTags(`${window.location.origin}/`, "wrapped", medium);

  async function shareCard() {
    if (!(card instanceof File)) return;
    setError(null);
    try {
      // Some apps drop `url` when there's a file, so the link also rides in the text.
      await navigator.share({
        files: [card],
        title: t("Our Us vs. Us Wrapped"),
        text: `${dareText(mode, usScore, t)} ${link("card")}`,
      });
      trackClient("wrapped_shared", { method: "share" }, roomId);
    } catch (e) {
      // Closing the share sheet isn't an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setError(t("Couldn't share the image. Try saving it instead."));
      }
    }
  }

  async function dare() {
    setError(null);
    const text = dareText(mode, usScore, t);
    const url = link("dare");
    try {
      if (canShareLinks) {
        await navigator.share({ title: "Us vs. Us", text, url });
      } else {
        try {
          await navigator.clipboard.writeText(`${text} ${url}`);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt(t("Copy this and send it to your friends:"), `${text} ${url}`); // clipboard blocked
          return;
        }
      }
      trackClient("wrapped_shared", { method: "dare", share_method: canShareLinks ? "native" : "copy" }, roomId);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError(t("Couldn't share the link."));
    }
  }

  const cardShareable = canShareFiles && card !== "failed";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        {cardShareable && (
          <Button size="lg" className="flex-1" onClick={shareCard} disabled={card === null}>
            {card === null ? t("Preparing…") : t("Share results")}
          </Button>
        )}
        <Button size="lg" variant={cardShareable ? "secondary" : "default"} className="flex-1" onClick={dare}>
          {copied ? t("Link copied!") : t("Dare your friends")}
        </Button>
      </div>
      <a
        href={imageUrl}
        download={FILE_NAME}
        onClick={() => trackClient("wrapped_shared", { method: "download" }, roomId)}
        className={cn(buttonVariants({ variant: "ghost" }), "w-full")}
      >
        {t("Save image")}
      </a>
      <p className="sr-only" aria-live="polite">
        {copied ? t("Link copied") : ""}
      </p>
      {error && (
        <p role="alert" className="text-destructive text-base">
          {error}
        </p>
      )}
      <Link
        href={createHref(game, mode)}
        onClick={() => trackClient("play_again_clicked", { mode, game }, roomId)}
        className={cn(buttonVariants({ size: "lg", variant: "outline" }), "w-full")}
      >
        {t("New room")}
      </Link>
    </div>
  );
}
