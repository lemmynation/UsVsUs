import { describe, expect, it } from "vitest";
import { revealCue } from "@/lib/game/presentation";
import { CUES } from "@/lib/sound";
import type { QuestionReveal } from "@/types/game";

const reveal = (points: Record<string, number>, award: QuestionReveal["award"] = null): QuestionReveal => ({
  answers: [],
  votes: null,
  skippedCount: 0,
  points,
  award,
});
const base = { meId: "me", myRole: "player" as const, streak: 0, streakCallout: 3 };

describe("revealCue", () => {
  it("cheers when you score, louder on a streak", () => {
    expect(revealCue({ ...base, mode: "couple", reveal: reveal({ me: 100 }) })).toBe("hit");
    expect(revealCue({ ...base, mode: "couple", reveal: reveal({ me: 100 }), streak: 3 })).toBe("streak");
  });

  it("womps when a 2-player guess misses", () => {
    expect(revealCue({ ...base, mode: "friends", reveal: reveal({}) })).toBe("miss");
  });

  it("lets a Mind Reader subject hear whether their partner read them", () => {
    const subject = { ...base, myRole: "subject" as const };
    expect(revealCue({ ...subject, mode: "couple", reveal: reveal({ partner: 100 }) })).toBe("hit");
    expect(revealCue({ ...subject, mode: "couple", reveal: reveal({}) })).toBe("miss");
  });

  it("in Circle only the badge winners hear anything", () => {
    const award = { label: "Chaos agent", playerIds: ["me"] };
    expect(revealCue({ ...base, mode: "circle", reveal: reveal({}, award) })).toBe("hit");
    expect(revealCue({ ...base, mode: "circle", reveal: reveal({}) })).toBeNull();
  });

  it("every cue is short and quiet", () => {
    for (const [name, cue] of Object.entries(CUES)) {
      expect(cue.gain, name).toBeLessThanOrEqual(0.1);
      const end = Math.max(...cue.notes.map(([, at, dur]) => at + dur));
      expect(end, name).toBeLessThan(1);
    }
  });
});
