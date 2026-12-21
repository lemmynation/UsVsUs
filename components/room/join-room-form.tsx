"use client";

import { useT } from "@/components/i18n/language";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { measure } from "@/lib/analytics/measurement";
import { ApiError, apiFetch } from "@/lib/client-api";
import { prefillNickname, rememberNickname } from "@/lib/typed-before-hydration";
import { NICKNAME_MAX } from "@/lib/rooms/rules";

export function JoinRoomForm({ code }: { code: string }) {
  const router = useRouter();
  const t = useT();
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Next keeps this page alive (hidden) after we navigate to the room. Clear the
  // "in progress" state when it hides, or coming back shows a stuck button.
  useEffect(() => () => setPending(false), []);
  // Keep anything typed before the page's code loaded (slow phones).
  useEffect(() => prefillNickname(setNickname), []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    measure("join_game_click", { player_role: "guest" });
    setPending(true);
    setError(null);
    try {
      const { roomId, alreadyMember } = await apiFetch<{ roomId: string; alreadyMember: boolean }>("/api/rooms/join", {
        method: "POST",
        body: { code, nickname },
      });
      if (!alreadyMember) measure("game_joined", { player_role: "guest" }, roomId);
      rememberNickname(nickname);
      router.push(`/room/${roomId}`);
    } catch (err) {
      if (err instanceof ApiError && err.code !== "nickname_taken" && err.code !== "network") {
        // Room-level problem (full, expired, started) — reload to show the right screen.
        router.refresh();
      }
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="nickname" className="text-base">
          {t("Your nickname")}
        </Label>
        <Input
          id="nickname"
          name="nickname"
          autoComplete="nickname"
          autoFocus
          required
          maxLength={NICKNAME_MAX}
          placeholder={t("What should everyone call you?")}
          value={nickname}
          onChange={(e) => {
            setNickname(e.target.value);
            setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "join-error" : undefined}
        />
      </div>
      {error && (
        <p id="join-error" role="alert" className="text-destructive text-base">
          {t(error)}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending || nickname.trim().length === 0}>
        {pending ? t("Joining…") : t("Join room")}
      </Button>
    </form>
  );
}
