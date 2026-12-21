"use client";

import { useT } from "@/components/i18n/language";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { GameAction } from "@/components/game/types";
import { Button } from "@/components/ui/button";
import type { Stroke } from "@/lib/chaos/artifact";
import type { ChaosJob, ChaosPlayerView } from "@/lib/chaos/projections";
import { cn } from "@/lib/utils";
import type { RoomView } from "@/types/room";
import { ChaosRecap, ChaosReveal } from "./chaos-reveal";
import { DrawingCanvas } from "./drawing-canvas";
import { LayersView } from "./layers-view";

export interface ChaosScreenProps {
  view: RoomView & { chaos: ChaosPlayerView };
  act: GameAction;
  pending: string | null;
  /** Pull the room view now (used when a step's overtime runs out). */
  refresh?: () => void;
}

const newKey = () => crypto.randomUUID().replaceAll("-", "").slice(0, 24);

/** Mutation Machine on a phone: whatever the server says this player should be doing. */
export function ChaosScreen(props: ChaosScreenProps) {
  const { chaos } = props.view;
  if (chaos.phase === "REVEAL") return <ChaosReveal {...props} />;
  if (chaos.phase === "RECAP") return <ChaosRecap {...props} />;
  const job = chaos.myJobs.find((j) => !j.submitted);
  // Keyed per job so drafts and choices reset between jobs.
  return job ? (
    <JobScreen key={`${chaos.matchId}:${chaos.step?.index}:${job.chain}`} {...props} job={job} />
  ) : (
    <Waiting {...props} />
  );
}

const everySecond = (tick: () => void) => {
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
};

/**
 * Seconds until `deadline`, ticking once a second. Null on the server and while the page
 * hydrates: the server's clock reading would never match the phone's, and React would
 * throw the server HTML away.
 */
export function useSecondsLeft(deadline: string | undefined): number | null {
  const now = useSyncExternalStore(
    everySecond,
    () => Math.floor(Date.now() / 1000),
    () => null,
  );
  if (now === null) return null;
  return deadline ? Math.max(0, Math.ceil(new Date(deadline).getTime() / 1000 - now)) : 0;
}

function StepHeader({ chaos, refresh }: { chaos: ChaosPlayerView; refresh?: () => void }) {
  const t = useT();
  const left = useSecondsLeft(chaos.step?.deadline);
  const overtime = useSecondsLeft(chaos.step?.autoSkipAt);
  // Once overtime is up, ask the server: our refresh is what moves the match on if
  // nobody else's has yet. Once per step.
  const asked = useRef<string | null>(null);
  const autoSkipAt = chaos.step?.autoSkipAt;
  useEffect(() => {
    if (!autoSkipAt || overtime === null || overtime > 0 || asked.current === autoSkipAt) return;
    asked.current = autoSkipAt;
    refresh?.();
  }, [autoSkipAt, overtime, refresh]);
  if (!chaos.step) return null;
  const mm = left === null ? "–:––" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground flex justify-between text-base font-semibold">
        <span>{t("Step {step} of {total}", { step: chaos.step.index, total: chaos.step.count })}</span>
        {left === null || left > 0 ? (
          <span
            aria-label={left === null ? undefined : t("{count} seconds left", { count: left })}
            className={cn("tabular-nums", left !== null && left <= 10 && "text-destructive")}
          >
            ⏱ {mm}
          </span>
        ) : (
          <span className="text-destructive tabular-nums">
            {overtime ? t("Time's up · moving on in {count}s", { count: overtime }) : t("Time's up · moving on now")}
          </span>
        )}
      </p>
      <div className="bg-muted h-2 overflow-hidden rounded-full" aria-hidden>
        <div
          className="bg-mode-gradient h-full rounded-full"
          style={{ width: `${(chaos.step.index / chaos.step.count) * 100}%` }}
        />
      </div>
    </div>
  );
}

function JobScreen({ view, act, pending, refresh, job }: ChaosScreenProps & { job: ChaosJob }) {
  const { chaos, room } = view;
  const t = useT();
  const detectJobs = chaos.myJobs.filter((j) => j.kind === "detect");
  // A new job opens where the last one was submitted (the bottom of a tall drawing screen),
  // which would hide its instructions, like the secret mutation. Start each one at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const submit = (body: Record<string, unknown>) =>
    act("answer", `/api/rooms/${room.id}/chaos/submit`, {
      step: chaos.step!.index,
      chain: job.chain,
      idempotencyKey: newKey(),
      ...body,
    });

  return (
    <>
      <StepHeader chaos={chaos} refresh={refresh} />
      {job.kind === "detect" ? (
        <DetectJob
          job={job}
          round={chaos.step!.round}
          position={
            detectJobs.length > 1
              ? t("{n} of {total}", { n: detectJobs.indexOf(job) + 1, total: detectJobs.length })
              : null
          }
          duo={chaos.isDuo}
          busy={pending !== null}
          onSubmit={(answer) => submit({ answer })}
        />
      ) : (
        <MakeJob
          job={job}
          draftKey={`uvu-chaos-draft:${chaos.matchId}:${chaos.step!.index}:${job.chain}`}
          busy={pending !== null}
          onSubmit={async (artifact) => {
            if (await submit({ artifact }))
              clearDraft(`uvu-chaos-draft:${chaos.matchId}:${chaos.step!.index}:${job.chain}`);
          }}
        />
      )}
    </>
  );
}

interface Draft {
  mode: "draw" | "text";
  strokes: Stroke[];
  text: string;
}

/** Drafts live in session storage, which can be missing or full: never let that break the game. */
function readDraft(key: string): Draft | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    // Only our own shape; the server validates the drawing again on submit anyway.
    if ((parsed.mode !== "draw" && parsed.mode !== "text") || !Array.isArray(parsed.strokes)) return null;
    const strokes = (parsed.strokes as Stroke[]).filter(
      (st) =>
        !!st &&
        Number.isInteger(st.c) &&
        (st.w === 1 || st.w === 2) &&
        Array.isArray(st.p) &&
        st.p.every((n) => Number.isInteger(n)),
    );
    return { mode: parsed.mode, strokes, text: String(parsed.text ?? "").slice(0, 80) };
  } catch {
    return null;
  }
}

function saveDraft(key: string, draft: Draft) {
  try {
    if (draft.strokes.length === 0 && draft.text === "") sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: the drawing just won't survive a reload.
  }
}

function clearDraft(key: string) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Nothing to do.
  }
}

/** Create or mutate: draw it, or describe it instead. */
const noSubscribe = () => () => {};

function MakeJob(props: {
  job: Extract<ChaosJob, { kind: "create" | "mutate" }>;
  /** Where this job's unsent work is kept on this phone (session storage). */
  draftKey: string;
  busy: boolean;
  onSubmit: (artifact: unknown) => void;
}) {
  // A reload (or the phone dropping the tab) shouldn't throw away a half-done drawing.
  // The server can't see this phone's storage, so the form remounts with the draft
  // once we're in the browser.
  const inBrowser = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  return (
    <MakeJobForm
      key={inBrowser ? "browser" : "server"}
      {...props}
      initial={inBrowser ? readDraft(props.draftKey) : null}
      persist={inBrowser}
    />
  );
}

function MakeJobForm({
  job,
  draftKey,
  busy,
  onSubmit,
  initial,
  persist,
}: {
  job: Extract<ChaosJob, { kind: "create" | "mutate" }>;
  draftKey: string;
  busy: boolean;
  onSubmit: (artifact: unknown) => void;
  initial: Draft | null;
  persist: boolean;
}) {
  const t = useT();
  const [mode, setMode] = useState<"draw" | "text">(initial?.mode ?? "draw");
  const [strokes, setStrokes] = useState<Stroke[]>(initial?.strokes ?? []);
  const [text, setText] = useState(initial?.text ?? "");
  useEffect(() => {
    if (persist) saveDraft(draftKey, { mode, strokes, text });
  }, [persist, draftKey, mode, strokes, text]);
  const ready = mode === "draw" ? strokes.length > 0 : text.trim().length > 0;
  const drawnBase = job.kind === "mutate" ? job.base.filter((l) => l.artifact?.medium === "drawing") : [];
  const otherBase = job.kind === "mutate" ? job.base.filter((l) => l.artifact?.medium !== "drawing") : [];

  return (
    <section aria-labelledby="job-heading" className="flex flex-col gap-4">
      {job.kind === "create" ? (
        <>
          <h1 id="job-heading" className="font-heading text-3xl font-extrabold">
            {t("Draw this:")} <span className="text-mode-gradient">{t(job.object)}</span>
          </h1>
          <p className="text-muted-foreground -mt-2 flex items-center gap-3 text-base">
            <span aria-hidden className="bg-muted shrink-0 rounded-xl p-2 text-lg">
              ✏️ → 🌀
            </span>
            {t("Only you can see it. Next, someone will secretly mutate your drawing.")}
          </p>
        </>
      ) : (
        <>
          <h1 id="job-heading" className="font-heading text-3xl font-extrabold">
            {t("Secretly mutate this")}
          </h1>
          <div className="border-mode-gradient rounded-2xl p-4" role="note">
            <p className="text-lg font-bold">
              🔒 {t("Secret:")} {t(job.mutation.label)}
            </p>
            <p className="text-muted-foreground text-base">{t(job.mutation.drawHint)}</p>
            <p className="text-muted-foreground mt-1 text-sm">
              {t("Add to it — you can't erase theirs. Don't write the answer!")}
            </p>
          </div>
          {otherBase.length > 0 && <LayersView layers={otherBase} label={t("The machine so far")} />}
        </>
      )}

      <div role="group" aria-label={t("How to answer")} className="bg-muted flex gap-1 self-start rounded-xl p-1">
        {(["draw", "text"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "h-11 rounded-lg px-4 text-sm font-medium",
              mode === m ? "bg-background shadow-sm" : "text-muted-foreground",
            )}
          >
            {m === "draw" ? t("✏️ Draw") : t("⌨️ Describe instead")}
          </button>
        ))}
      </div>

      {mode === "draw" ? (
        <DrawingCanvas
          base={drawnBase}
          strokes={strokes}
          onChange={setStrokes}
          label={job.kind === "create" ? t("Your drawing") : t("The machine, with your mutation")}
        />
      ) : (
        <label className="flex flex-col gap-2">
          <span className="text-base font-medium">
            {job.kind === "create" ? t("Describe it in a few words") : t("Describe how it changes")}
          </span>
          <input
            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-12 w-full rounded-xl border bg-transparent px-4 text-base outline-none focus-visible:ring-3"
            maxLength={80}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={job.kind === "create" ? t("e.g. a fat little duck") : t("e.g. now it has a huge frown")}
          />
        </label>
      )}

      <Button
        size="lg"
        disabled={!ready || busy}
        onClick={() => onSubmit(mode === "draw" ? { medium: "drawing", strokes } : { medium: "text", text })}
      >
        {busy ? t("Sending…") : t("Submit")}
      </Button>
    </section>
  );
}

function DetectJob({
  job,
  round,
  position,
  duo,
  busy,
  onSubmit,
}: {
  job: Extract<ChaosJob, { kind: "detect" }>;
  round: number;
  position: string | null;
  duo: boolean;
  busy: boolean;
  onSubmit: (answer: { objectId?: string; mutationId: string }) => void;
}) {
  const t = useT();
  const [objectId, setObjectId] = useState<string | null>(null);
  const [mutationId, setMutationId] = useState<string | null>(null);
  const ready = !!mutationId && (!job.objectChoices || !!objectId);
  const question =
    round === 2 ? t("What changed this time?") : duo ? t("What did they do to it?") : t("What happened to it?");
  const instruction =
    round === 2
      ? t("It's been secretly mutated again. Spot the newest change.")
      : job.objectChoices
        ? t("Someone drew a thing, then someone else secretly mutated it. Work out what it was and what changed.")
        : duo
          ? t("Your partner secretly mutated it. Spot what they did.")
          : t("Someone secretly mutated it. Spot what they did.");

  return (
    <section aria-labelledby="detect-heading" className="flex flex-col gap-4">
      <h1 id="detect-heading" className="font-heading text-3xl font-extrabold">
        🔎 {t("Detect")}
        {position ? ` · ${position}` : ""}
      </h1>
      <p className="text-muted-foreground -mt-2 text-base">{instruction}</p>
      <LayersView layers={job.layers} label={t("The finished machine")} />
      {job.objectChoices && (
        <ChoiceGroup
          label={t("What was it before?")}
          choices={job.objectChoices}
          value={objectId}
          onChange={setObjectId}
        />
      )}
      <ChoiceGroup label={question} choices={job.mutationChoices} value={mutationId} onChange={setMutationId} />
      <Button
        size="lg"
        disabled={!ready || busy}
        onClick={() => onSubmit({ mutationId: mutationId!, ...(objectId ? { objectId } : {}) })}
      >
        {busy ? t("Locking in…") : t("Lock in")}
      </Button>
    </section>
  );
}

function ChoiceGroup({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Array<{ id: string; label: string }>;
  value: string | null;
  onChange: (id: string) => void;
}) {
  const t = useT();
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <p className="text-lg font-semibold">{label}</p>
      <div className="grid grid-cols-2 gap-2">
        {choices.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={value === c.id}
            onClick={() => onChange(c.id)}
            className={cn(
              "focus-visible:ring-ring/50 min-h-14 rounded-2xl border-2 px-3 text-base font-semibold outline-none focus-visible:ring-3",
              value === c.id ? "border-primary bg-primary/15" : "border-border bg-card",
            )}
          >
            {t(c.label)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Done with this step: who we're waiting on, and (host) skip once the timer is up. */
function Waiting({ view, act, pending, refresh }: ChaosScreenProps) {
  const { chaos, players, me, room } = view;
  const t = useT();
  const left = useSecondsLeft(chaos.step?.deadline);
  const total = chaos.assignedCount;
  const done = total - chaos.waitingOn.length;
  const names = chaos.waitingOn.map((id) => players.find((p) => p.id === id)?.nickname ?? t("someone"));
  return (
    <>
      <StepHeader chaos={chaos} refresh={refresh} />
      <section
        role="status"
        aria-live="polite"
        className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
      >
        <span aria-hidden className="text-6xl">
          ✅
        </span>
        <h1 className="font-heading text-3xl font-extrabold">{t("Done!")}</h1>
        {total > 0 && (
          <div className="bg-card flex flex-wrap items-center justify-center gap-2 rounded-2xl px-4 py-3">
            <span className="flex gap-1" aria-hidden>
              {Array.from({ length: total }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    "size-3 rounded-full border-2 motion-safe:transition-colors",
                    index < done ? "bg-primary border-primary" : "border-muted-foreground",
                  )}
                />
              ))}
            </span>
            <span className="font-semibold tabular-nums">{t("{n} of {total}", { n: done, total })}</span>
          </div>
        )}
        <p className="text-muted-foreground text-lg wrap-anywhere">
          {names.length > 0 ? t("Waiting for {name}…", { name: names.join(", ") }) : t("Moving on…")}
        </p>
      </section>
      {me.isHost && names.length > 0 && (
        <Button
          variant="secondary"
          disabled={left === null || left > 0 || pending !== null}
          onClick={() =>
            act("skip", `/api/rooms/${room.id}/chaos/advance`, {
              stateVersion: chaos.stateVersion,
              action: "skip_waiting",
            })
          }
        >
          {left !== null && left > 0 ? t("Skip waiting in {count}s", { count: left }) : t("Skip waiting")}
        </Button>
      )}
    </>
  );
}
