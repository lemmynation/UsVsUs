"use client";

import { T, useT } from "@/components/i18n/language";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { ConnectionBanner } from "@/components/game/connection-banner";
import { ChaosScreen } from "@/components/chaos/chaos-screen";
import { HowToPlay } from "@/components/home/game-card";
import { ConnectTv } from "@/components/party/connect-tv";
import { GameScreen } from "@/components/game/game-screen";
import { SoundPrompt, SoundToggle, useAudioUnlock } from "@/components/game/sound-toggle";
import { FloatingReactions, ReactionsContext } from "@/components/game/reactions";
import { CheckoutReturn } from "@/components/premium/checkout-return";
import { PackPicker } from "@/components/premium/pack-picker";
import { PackTeaser } from "@/components/premium/pack-teaser";
import { Button } from "@/components/ui/button";
import { useRoom, type RealtimeConfig } from "@/hooks/use-room";
import { ApiError, apiFetch } from "@/lib/client-api";
import { measure, type GameTransition } from "@/lib/analytics/measurement";
import { MODE_META } from "@/lib/modes";
import { seriesHeadline } from "@/lib/game/series";
import { errorMessage } from "@/lib/rooms/errors";
import { audienceFor, gameForExperience } from "@/lib/games";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { RoomView } from "@/types/room";
import { InvitePanel } from "./invite-panel";
import { PlayerAvatar } from "./player-avatar";
import { StatusCard } from "./status-card";

export function Lobby({
  initialView,
  realtime,
  partyScreen = false,
}: {
  initialView: RoomView;
  realtime: RealtimeConfig | null;
  /** Party Screen (TV) is switched on for this deployment. */
  partyScreen?: boolean;
}) {
  const router = useRouter();
  const t = useT();
  const { view, error, refresh, reconnecting, floating, sendReaction } = useRoom(initialView, realtime);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  // State updates only land on the next render; a fast double-tap gets in before that.
  // This ref locks host actions synchronously, on the first tap.
  const busy = useRef(false);
  const [packChoice, setPackChoice] = useState<string | null>(null);
  useAudioUnlock();
  // After a payment is confirmed, pick the new pack and pull the fresh room view.
  const onUnlocked = useCallback(
    (packSlug: string) => {
      setPackChoice(packSlug);
      void refresh();
    },
    [refresh],
  );

  const { room, players, me } = view;
  const nicknameOf = (id: string) => players.find((p) => p.id === id)?.nickname ?? t("Someone who left");
  const meta = MODE_META[room.mode];
  const host = players.find((p) => p.isHost);
  const missing = Math.max(0, room.minPlayers - players.length);
  const waitingForPlayers =
    missing === 1
      ? t("Waiting for 1 more player to join.")
      : t("Waiting for {count} more players to join.", { count: missing });
  const premium = view.premium;
  const unlockedPacks = premium.packs.filter((p) => p.unlocked);
  // Only an unlocked pack can be chosen; the server checks again when the game starts.
  const chosenPack = unlockedPacks.find((p) => p.slug === packChoice) ?? null;

  // The page's metadata title is fixed ("Lobby"); keep the tab in step with where the room is.
  const tabTitle =
    room.status === "IN_GAME"
      ? gameForExperience(room.experience).name
      : room.status === "WRAPPED"
        ? t("Results")
        : room.status === "LOBBY"
          ? t("Lobby")
          : null;
  useEffect(() => {
    if (tabTitle) document.title = `${tabTitle} — Us vs. Us`;
  }, [tabTitle]);

  // A little pop whenever someone new walks into the lobby (not for who was already there).
  const playerCount = players.length;
  const seenCount = useRef(playerCount);
  useEffect(() => {
    if (room.status === "LOBBY" && playerCount > seenCount.current) play("join");
    seenCount.current = playerCount;
  }, [playerCount, room.status]);

  async function act(key: string, path: string, body?: unknown, { refreshAfter = true } = {}) {
    // Answers guard against double taps themselves, so they never wait on (or block) host actions.
    const exclusive = key !== "answer";
    let released = false;
    if (exclusive && busy.current) return false;
    if (exclusive) {
      busy.current = true;
      setPending(key);
    }
    setActionError(null);
    try {
      const receipt = await apiFetch<{ transition?: GameTransition } | null>(path, {
        method: "POST",
        body: body ?? {},
      });
      if (receipt?.transition)
        measure(receipt.transition, {
          game_mode: room.mode,
          player_role: me.isHost ? "host" : "guest",
          player_count: players.length,
        });
      // Release before the follow-up refresh: on a slow connection the next screen can
      // arrive (via realtime) while that refresh is still loading, and its taps must work.
      if (exclusive) {
        released = true;
        busy.current = false;
        setPending(null);
      }
      if (refreshAfter) await refresh();
      return true;
    } catch (err) {
      // The game moved on under us (double tap, another host, a reveal, a second Start):
      // nothing went wrong from the player's point of view — just catch up quietly.
      const alreadyDone =
        err instanceof ApiError &&
        (err.code === "stale_state" ||
          err.code === "not_open" ||
          err.code === "step_closed" ||
          err.code === "no_match" ||
          (key === "start" && err.code === "not_in_lobby"));
      if (alreadyDone) {
        await refresh();
        return false;
      }
      // The choices changed under the player (e.g. a vote for someone who just left):
      // show the fresh choices and say why, instead of a confusing "not an option".
      if (key === "answer" && err instanceof ApiError && err.code === "invalid_answer") {
        await refresh();
        setActionError("The choices just changed (someone left). Please pick again.");
        return false;
      }
      setActionError(err instanceof ApiError ? err.message : errorMessage("unknown"));
      return false;
    } finally {
      // An older refresh must not release a newer action.
      if (exclusive && !released) {
        busy.current = false;
        setPending(null);
      }
    }
  }

  async function leave() {
    const question =
      room.status === "IN_GAME"
        ? t("Leave the game? You won't be able to rejoin until it ends.")
        : t("Leave this room?");
    if (!window.confirm(question)) return;
    // No refresh: we're no longer a member, so it would flash "Room unavailable".
    if (await act("leave", `/api/rooms/${room.id}/leave`, undefined, { refreshAfter: false })) router.push("/");
  }

  async function kick(playerId: string, nickname: string) {
    if (!window.confirm(t("Remove {name} from the room?", { name: nickname }))) return;
    await act(`kick:${playerId}`, `/api/rooms/${room.id}/kick`, { playerId });
  }

  if (error === "kicked") {
    return <StatusCard emoji="👋" title="You were removed" message={errorMessage("kicked")} />;
  }
  if (error) {
    return <StatusCard emoji="🤔" title="Room unavailable" message={errorMessage(error)} />;
  }
  if (room.status === "EXPIRED") {
    return <StatusCard emoji="⌛" title="Room expired" message={errorMessage("room_expired")} />;
  }
  if (room.status === "ABANDONED" || room.status === "COMPLETED") {
    return <StatusCard emoji="🚪" title="Room closed" message={errorMessage("room_closed")} />;
  }

  const game = view.game;
  const chain = room.experience === "chain_reactions";
  const chaos = view.chaos;
  const playing = room.status === "IN_GAME" || room.status === "WRAPPED";
  const inGame = !chain && game !== null && playing;
  const inChaos = chain && chaos !== null && playing;
  const gameMeta = gameForExperience(room.experience);
  const label = audienceFor(gameMeta.key, room.mode).label;

  return (
    <div className={cn(meta.className, "flex flex-1 flex-col gap-6")}>
      <ConnectionBanner reconnecting={reconnecting} />
      <header className="flex items-center justify-between gap-3">
        <Wordmark />
        <div className="flex items-center gap-2">
          {inGame && <SoundToggle />}
          <span className="bg-mode-gradient rounded-full px-3 py-1 text-sm font-semibold text-[oklch(0.18_0.04_300)]">
            {chain ? "⚡" : meta.emoji} {t(label)}
          </span>
        </div>
      </header>

      {inChaos ? (
        <>
          <ReactionsContext.Provider value={sendReaction}>
            <ChaosScreen view={{ ...view, chaos }} act={act} pending={pending} refresh={refresh} />
          </ReactionsContext.Provider>
          <FloatingReactions items={floating} />
          {actionError && (
            <p role="alert" className="text-destructive text-base">
              {t(actionError)}
            </p>
          )}
          {chaos.phase !== "RECAP" && (
            <Button variant="ghost" onClick={leave} disabled={pending !== null}>
              {t("Leave game")}
            </Button>
          )}
        </>
      ) : inGame ? (
        <>
          <ReactionsContext.Provider value={sendReaction}>
            <GameScreen view={{ ...view, game }} act={act} pending={pending} />
          </ReactionsContext.Provider>
          <FloatingReactions items={floating} />
          {actionError && (
            <p role="alert" className="text-destructive text-base">
              {t(actionError)}
            </p>
          )}
          {game.phase !== "FINISHED" && (
            <Button variant="ghost" onClick={leave} disabled={pending !== null}>
              {t("Leave game")}
            </Button>
          )}
        </>
      ) : room.status !== "LOBBY" ? (
        <StatusCard emoji="🚪" title="Room closed" message={errorMessage("room_closed")} />
      ) : (
        <>
          <div>
            <h1 className="font-heading text-4xl font-extrabold break-words">{room.name ?? t("{label} lobby", { label: t(label) })}</h1>
            {/* People who came in by link never saw the home page: one line on what this game is. */}
            <p className="text-muted-foreground mt-1 text-base">
              <strong className="text-foreground">
                {gameMeta.emoji} {gameMeta.name}:
              </strong>{" "}
              {t(gameMeta.pitch)} {t("About {duration}.", { duration: t(gameMeta.duration) })}
            </p>
            {chain && chaos?.phase === "RECAP" && (
              <p role="status" className="mt-2 text-base">
                🔁 <span className="font-semibold">{t("Rematch!")}</span> {t("New things to draw, new mutations.")}
              </p>
            )}
            {!chain && game?.phase === "FINISHED" && (
              <p role="status" className="mt-2 text-base">
                🔁 <span className="font-semibold">{t("Rematch!")}</span>{" "}
                {t("Same crew, fresh questions. Anyone who left can rejoin with the code.")}
                {game.series && (
                  <span className="mt-1 block font-semibold">
                    🏆 {seriesHeadline(game.series, (id) => (id === me.playerId ? t("You") : nicknameOf(id)), t)}
                  </span>
                )}
              </p>
            )}
          </div>

          <InvitePanel
            roomId={room.id}
            joinCode={room.joinCode}
            gameName={gameMeta.name}
            full={players.length >= room.maxPlayers}
          />

          <section aria-labelledby="players-heading" className="flex flex-col gap-3">
            <h2 id="players-heading" className="flex items-baseline justify-between text-lg font-semibold">
              {t("Players")}
              <span className={cn("rounded-full px-3 py-1 text-base font-semibold tabular-nums", missing ? "bg-muted" : "bg-emerald-400/15 text-emerald-300")} data-testid="player-count">
                {players.length}/{room.maxPlayers}
              </span>
            </h2>
            {room.minPlayers < room.maxPlayers && (
              <p className="text-muted-foreground text-sm">
                {t("Start with {count} or more players", { count: room.minPlayers })}
              </p>
            )}
            <ul className="flex flex-col gap-2" aria-live="polite">
              {players.map((p) => (
                <li key={p.id} className="bg-card flex items-center gap-3 rounded-2xl p-3">
                  <PlayerAvatar nickname={p.nickname} className="pop-in" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-lg font-semibold">
                      {p.nickname}
                      {p.id === me.playerId && <span className="text-muted-foreground font-normal"> {t("(you)")}</span>}
                    </span>
                    <span className="text-muted-foreground flex items-center gap-1.5 text-sm">
                      {p.isHost && <span>👑 {t("Host")} ·</span>}
                      <span
                        aria-hidden
                        className={cn("size-2 rounded-full", p.isOnline ? "bg-emerald-400" : "bg-muted-foreground/50")}
                      />
                      {p.isOnline ? t("Here") : t("Away")}
                    </span>
                  </span>
                  {me.isHost && p.id !== me.playerId && (
                    <Button
                      variant="ghost"
                      onClick={() => kick(p.id, p.nickname)}
                      disabled={pending !== null}
                      aria-label={t("Remove {name}", { name: p.nickname })}
                    >
                      {t("Remove")}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <SoundPrompt />
          {chain && me.isHost && partyScreen && <ConnectTv roomId={room.id} />}

          {!chain && me.isHost && premium.enabled && (
            <>
              <CheckoutReturn roomId={room.id} pendingCheckout={premium.pendingCheckout} onUnlocked={onUnlocked} />
              <PackPicker
                roomId={room.id}
                premium={premium}
                selected={chosenPack?.slug ?? null}
                onSelect={setPackChoice}
              />
            </>
          )}
          {/* Payments off: every host can say they'd play a pack (interest only). Lobby only, never mid-game. */}
          {!chain && me.isHost && !premium.enabled && premium.comingSoon?.length ? (
            <PackTeaser roomId={room.id} packs={premium.comingSoon} />
          ) : null}
          {!chain && !me.isHost && unlockedPacks.length > 0 && (
            <p className="border-mode-gradient rounded-2xl p-4 text-center text-lg">
              {t("{packs} unlocked for this room", { packs: unlockedPacks.map((p) => `${p.emoji} ${p.name}`).join(" · ") })}
            </p>
          )}

          {/* People who came in by link never saw the home page: explain the game here too. */}
          <HowToPlay game={gameMeta} mode={room.mode} />

          {actionError && (
            <p role="alert" className="text-destructive text-base">
              {t(actionError)}
            </p>
          )}

          {/* Pinned to the bottom of the screen: the host never has to scroll to start. */}
          <div className="bg-background/90 sticky bottom-0 z-10 -mx-1 mt-auto flex flex-col gap-3 px-1 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
            {me.isHost ? (
              <>
                <Button
                  size="lg"
                  onClick={() =>
                    chain
                      ? act("start", `/api/rooms/${room.id}/chaos/start`, {})
                      : act("start", `/api/rooms/${room.id}/start`, { packSlug: chosenPack?.slug ?? null })
                  }
                  disabled={missing > 0 || pending !== null}
                  aria-describedby="start-hint"
                >
                  {pending === "start"
                    ? t("Starting…")
                    : chain
                      ? t("Start {name}", { name: "Mutation Machine" })
                      : chosenPack
                        ? t("Start {name}", { name: chosenPack.name })
                        : t("Start game")}
                </Button>
                <p id="start-hint" className="text-muted-foreground text-center text-base" aria-live="polite">
                  {missing === 0 ? t("Everyone ready? Let's go.") : waitingForPlayers}
                </p>
              </>
            ) : (
              <p className="bg-card rounded-2xl px-4 py-3 text-center text-base break-words" aria-live="polite">
                {missing > 0 ? (
                  <strong>{waitingForPlayers}</strong>
                ) : (
                  <T text="Waiting for {name} to start…" vars={{ name: <strong>{host?.nickname ?? t("the host")}</strong> }} />
                )}
              </p>
            )}
          </div>
          <Button variant="ghost" onClick={leave} disabled={pending !== null}>
            {t("Leave room")}
          </Button>
        </>
      )}
    </div>
  );
}
