"use client";

import { useT } from "@/components/i18n/language";
import { Check, Copy, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { withTags } from "@/lib/analytics/attribution";
import { trackClient } from "@/lib/client-api";

const noSubscribe = () => () => {};

/** Browser-only values; the server render uses the fallbacks. */
function useBrowserValue<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(noSubscribe, read, () => serverValue);
}

/**
 * The room code and the one thing a host needs to do first: get the link to the others.
 * Phones get the native share sheet (Messenger, Viber, SMS…); everything gets Copy link.
 * Once the room is full it shrinks to a single line so Start moves up.
 */
export function InvitePanel({
  roomId,
  joinCode,
  gameName = "Us vs. Us",
  full = false,
}: {
  roomId: string;
  joinCode: string;
  gameName?: string;
  full?: boolean;
}) {
  const t = useT();
  const origin = useBrowserValue(() => window.location.origin, "");
  const canShare = useBrowserValue(() => typeof navigator.share === "function", false);
  const [copied, setCopied] = useState(false);
  // Tagged so the dashboard can tell invite arrivals from other visits (see lib/analytics/attribution.ts).
  const inviteUrl = origin ? withTags(`${origin}/join/${joinCode}`, "invite") : `/join/${joinCode}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      trackClient("invite_shared", { method: "copy" }, roomId);
    } catch {
      window.prompt(t("Copy this invite link:"), inviteUrl);
    }
  }

  async function share() {
    try {
      await navigator.share({
        title: "Us vs. Us",
        text: t("Play {game} with me on Us vs. Us! Tap to join, no app needed (code {code}).", {
          game: gameName,
          code: joinCode,
        }),
        url: inviteUrl,
      });
      trackClient("invite_shared", { method: "native" }, roomId);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // user closed the sheet
      await copy();
    }
  }

  if (full) {
    return (
      <p className="bg-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-base">
        <span>{t("Everyone's in")} 🎉</span>
        <span className="text-muted-foreground">
          {t("Code")}{" "}
          <span className="text-foreground font-mono font-semibold" data-testid="join-code">
            {joinCode}
          </span>
        </span>
      </p>
    );
  }

  return (
    <section aria-labelledby="invite-heading" className="border-mode-gradient flex flex-col gap-4 rounded-3xl p-5">
      <div className="flex flex-col items-center gap-1 text-center">
        <h2 id="invite-heading" className="text-muted-foreground text-base">
          {t("Room code")}
        </h2>
        <p className="font-mono text-5xl font-bold tracking-[0.2em]" data-testid="join-code">
          {joinCode}
        </p>
        <p className="text-muted-foreground text-sm">
          {t("Send the link: they tap it and they're in. No app needed.")}
        </p>
      </div>
      <div className="flex gap-3">
        {canShare && (
          <Button className="flex-1" onClick={share}>
            <Share2 aria-hidden /> {t("Share invite")}
          </Button>
        )}
        <Button className="flex-1" variant={canShare ? "secondary" : "default"} onClick={copy}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? t("Copied!") : t("Copy link")}
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">
        {copied ? t("Invite link copied") : ""}
      </p>
    </section>
  );
}
