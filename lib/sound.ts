/**
 * Small game sounds, synthesized with the Web Audio API: no audio files, so nothing to
 * license or download. Browser-only. Off-limits until the page has had a tap (browsers
 * block audio before that); quiet; and they follow the phone's silent switch where the
 * browser lets us ask for that ("ambient" audio session).
 *
 * Muted until the player turns them on (remembered on this phone only).
 */

const STORAGE_KEY = "uvu:sound";

type Wave = OscillatorType;
/** [frequency Hz, start offset s, duration s] */
type Note = readonly [number, number, number];

/** The sound cues, as notes. Kept as data so they're easy to tune and unit-test. */
export const CUES = {
  /** Drumroll beat: one short blip per "3 · 2 · 1". */
  tick: { wave: "square", gain: 0.035, notes: [[880, 0, 0.06]] },
  /** Round starting. */
  start: {
    wave: "triangle",
    gain: 0.07,
    notes: [
      [523.25, 0, 0.12],
      [783.99, 0.1, 0.2],
    ],
  },
  /** You nailed it: a bright major arpeggio. */
  hit: {
    wave: "triangle",
    gain: 0.08,
    notes: [
      [523.25, 0, 0.12],
      [659.25, 0.08, 0.12],
      [783.99, 0.16, 0.12],
      [1046.5, 0.24, 0.28],
    ],
  },
  /** On a streak: the same, an octave up with a sparkle. */
  streak: {
    wave: "triangle",
    gain: 0.08,
    notes: [
      [659.25, 0, 0.1],
      [783.99, 0.07, 0.1],
      [1046.5, 0.14, 0.1],
      [1318.5, 0.21, 0.1],
      [1568, 0.28, 0.3],
    ],
  },
  /** Missed / you two disagreed: a comic "womp womp". */
  miss: {
    wave: "sawtooth",
    gain: 0.04,
    notes: [
      [392, 0, 0.22],
      [311.13, 0.24, 0.42],
    ],
  },
  /** You picked an answer: a soft wooden tap. */
  tap: { wave: "sine", gain: 0.08, notes: [[660, 0, 0.07]] },
  /** Someone joined the lobby: a bubbly pop up. */
  join: {
    wave: "sine",
    gain: 0.08,
    notes: [
      [587.33, 0, 0.08],
      [880, 0.06, 0.14],
    ],
  },
  /** You caught a butterfly: a quick fluttery trill. */
  flutter: {
    wave: "triangle",
    gain: 0.05,
    notes: [
      [1174.66, 0, 0.05],
      [1318.51, 0.04, 0.05],
      [1567.98, 0.08, 0.05],
      [1318.51, 0.12, 0.05],
      [1760, 0.16, 0.12],
    ],
  },
  /** Results are in. */
  fanfare: {
    wave: "triangle",
    gain: 0.08,
    notes: [
      [392, 0, 0.14],
      [523.25, 0.14, 0.14],
      [659.25, 0.28, 0.14],
      [783.99, 0.42, 0.45],
    ],
  },
} as const satisfies Record<string, { wave: Wave; gain: number; notes: readonly Note[] }>;

export type Cue = keyof typeof CUES;

let context: AudioContext | null = null;
// Holds the choice when storage is blocked, until the page closes.
let fallback = false;

export function soundEnabled(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return fallback;
  }
}

const listeners = new Set<() => void>();

/** For useSyncExternalStore: re-render the mute button when the setting changes. */
export function subscribeSound(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function setSoundEnabled(on: boolean): void {
  fallback = on;
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: `fallback` keeps the choice.
  }
  if (!on) void context?.suspend();
  for (const notify of listeners) notify();
}

/** Creates/resumes the audio context. Call from a tap: that's the only time browsers allow it. */
export function unlockAudio(): void {
  if (typeof window === "undefined" || !soundEnabled()) return;
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient"; // follow the silent switch, mix with music
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    context = null; // no Web Audio: the game just stays silent
  }
}

/** Plays a cue if sound is on and the page has been tapped at least once. Never throws. */
export function play(cue: Cue): void {
  if (typeof window === "undefined" || !soundEnabled() || !context || context.state !== "running") return;
  try {
    const { wave, gain, notes } = CUES[cue];
    const now = context.currentTime;
    for (const [freq, at, dur] of notes) {
      const osc = context.createOscillator();
      const amp = context.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      // Short attack and release, so notes don't click.
      amp.gain.setValueAtTime(0, now + at);
      amp.gain.linearRampToValueAtTime(gain, now + at + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + at + dur);
      osc.connect(amp).connect(context.destination);
      osc.start(now + at);
      osc.stop(now + at + dur + 0.02);
    }
  } catch {
    // Audio failing must never break the game.
  }
}
