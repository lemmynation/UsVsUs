"use client";

import { useT } from "@/components/i18n/language";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { measure } from "@/lib/analytics/measurement";
import { ApiError, apiFetch, trackClient } from "@/lib/client-api";
import { MODE_META } from "@/lib/modes";
import { NICKNAME_MAX, ROOM_NAME_MAX } from "@/lib/rooms/rules";
import { prefillNickname, rememberNickname, takeTypedValue } from "@/lib/typed-before-hydration";
import type { Experience, Mode } from "@/types/room";

export function CreateRoomForm({
  mode,
  experience = "quick_party",
  label = MODE_META[mode].label,
}: {
  mode: Mode;
  experience?: Experience;
  /** What the button calls the room: "Couple", "Circle Chaos"… */
  label?: string;
}) {
  const router = useRouter();
  const t = useT();
  const [nickname, setNickname] = useState("");
  const [roomName, setRoomName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Next keeps this page alive (hidden) after we navigate to the room. Clear the
  // "in progress" state when it hides, or coming back shows a stuck button.
  useEffect(() => () => setPending(false), []);
  // Keep anything typed before the page's code loaded (slow phones).
  useEffect(() => {
    prefillNickname(setNickname);
    takeTypedValue("roomName", setRoomName);
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    trackClient("creation_initiated", { mode, experience });
    measure("create_game_click", { game_mode: mode, player_role: "host" });
    setPending(true);
    setError(null);
    try {
      const { roomId, returningHost } = await apiFetch<{ roomId: string; returningHost: boolean }>("/api/rooms", {
        method: "POST",
        body: { mode, nickname, roomName: roomName || null, experience },
      });
      measure("game_created", { game_mode: mode, player_role: "host" }, roomId);
      if (returningHost) measure("returning_host", { game_mode: mode, player_role: "host" }, roomId);
      rememberNickname(nickname);
      router.push(`/room/${roomId}`);
    } catch (err) {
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
          placeholder={t("e.g. Lem")}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "create-error" : undefined}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="roomName" className="text-base">
          {t("Room name")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span>
        </Label>
        <Input
          id="roomName"
          name="roomName"
          autoComplete="off"
          maxLength={ROOM_NAME_MAX}
          placeholder={mode === "circle" ? t("e.g. Friday barkada") : t("e.g. Date night")}
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
        />
      </div>
      {error && (
        <p id="create-error" role="alert" className="text-destructive text-base">
          {t(error)}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending || nickname.trim().length === 0}>
        {pending ? t("Creating…") : t("Create {label} room", { label: t(label) })}
      </Button>
    </form>
  );
}
