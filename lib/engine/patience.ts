import type { Mood, RubricSkill, Scenario } from "@/lib/types";

export function moodFor(patience: number): Mood {
  if (patience >= 70) return "cooperative";
  if (patience >= 40) return "guarded";
  if (patience >= 15) return "angry";
  return "ready to walk";
}

export function average(scores: Record<RubricSkill, number>): number {
  const values = Object.values(scores);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export type PatienceInput = {
  current: number;
  scores: Record<RubricSkill, number>;
  triggerIds: string[];
  goalsAdvanced: number;
};

export type PatienceResult = {
  patience: number;
  delta: number;
  breakdown: { rubric: number; triggers: number; goals: number };
  mood: Mood;
};

/** delta = (avgRubricScore − 2) × 6 + Σ trigger deltas + 8 × goalsAdvanced, clamped to 0–100. */
export function computePatience(scenario: Scenario, input: PatienceInput): PatienceResult {
  const rubric = Math.round((average(input.scores) - 2) * 6);
  const triggers = input.triggerIds.reduce((sum, id) => {
    const t = scenario.hidden.triggers.find((x) => x.id === id);
    return sum + (t ? t.delta : 0);
  }, 0);
  const goals = 8 * input.goalsAdvanced;
  const delta = rubric + triggers + goals;
  const patience = Math.max(0, Math.min(100, input.current + delta));
  return { patience, delta, breakdown: { rubric, triggers, goals }, mood: moodFor(patience) };
}
