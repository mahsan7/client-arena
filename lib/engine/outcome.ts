import type { Commitment, Outcome, RubricEntry, RubricSkill, Scenario } from "@/lib/types";
import { RUBRIC_SKILLS } from "@/lib/types";

export type OutcomeInput = {
  patience: number;
  redLinesCrossed: string[];
  goals: Record<string, boolean>;
  commitments: Commitment[];
  rubric: RubricEntry[];
};

export type OutcomeResult = {
  outcome: Outcome;
  retainedUsd: number;
  leakedUsd: number;
  skillAverages: Record<RubricSkill, number>;
  overallScore: number;
  reason: string;
};

const RETAIN_FACTOR: Record<Outcome, number> = { saved: 1, at_risk: 0.5, lost: 0 };

export function decideOutcome(scenario: Scenario, input: Pick<OutcomeInput, "patience" | "redLinesCrossed" | "goals">): {
  outcome: Outcome;
  reason: string;
} {
  if (input.redLinesCrossed.length > 0) return { outcome: "lost", reason: "A red line was crossed." };
  if (input.patience <= 0) return { outcome: "lost", reason: "The client ran out of patience." };
  const primaryMet = scenario.hidden.primaryGoals.every((g) => input.goals[g.id]);
  if (primaryMet && input.patience >= 40) return { outcome: "saved", reason: "All primary goals met with patience at 40 or above." };
  if (!primaryMet) return { outcome: "at_risk", reason: "Not every primary goal was met." };
  return { outcome: "at_risk", reason: "Goals met, but the client's patience ended below 40." };
}

export function skillAverages(rubric: RubricEntry[]): Record<RubricSkill, number> {
  const out = {} as Record<RubricSkill, number>;
  for (const skill of RUBRIC_SKILLS) {
    const vals = rubric.map((r) => r.scores[skill]).filter((v) => typeof v === "number");
    out[skill] = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0;
  }
  return out;
}

export function computeOutcome(scenario: Scenario, input: OutcomeInput): OutcomeResult {
  const { outcome, reason } = decideOutcome(scenario, input);
  const retainedUsd = Math.round(scenario.accountValue * RETAIN_FACTOR[outcome]);
  const leakedUsd = Math.round(input.commitments.reduce((sum, c) => sum + c.costUsd, 0));
  const averages = skillAverages(input.rubric);
  const overall = RUBRIC_SKILLS.reduce((s, k) => s + averages[k], 0) / RUBRIC_SKILLS.length;
  return {
    outcome,
    retainedUsd,
    leakedUsd,
    skillAverages: averages,
    overallScore: Math.round((overall / 4) * 100),
    reason,
  };
}
