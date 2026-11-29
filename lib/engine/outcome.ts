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

export const RETAIN_FACTOR: Record<Outcome, number> = { saved: 1, at_risk: 0.5, lost: 0 };
export const OUTCOME_LABEL: Record<Outcome, string> = { saved: "Saved", at_risk: "At risk", lost: "Lost" };
export const SAVED_MIN_PATIENCE = 40;

export function decideOutcome(scenario: Scenario, input: Pick<OutcomeInput, "patience" | "redLinesCrossed" | "goals">): {
  outcome: Outcome;
  reason: string;
} {
  if (input.redLinesCrossed.length > 0) {
    const crossed = input.redLinesCrossed.map((id) => scenario.hidden.redLines.find((r) => r.id === id)?.description ?? id);
    return { outcome: "lost", reason: `A red line was crossed: ${crossed.join("; ")}` };
  }
  if (input.patience <= 0) return { outcome: "lost", reason: "The client ran out of patience." };
  const missed = scenario.hidden.primaryGoals.filter((g) => !input.goals[g.id]);
  if (missed.length > 0) {
    return { outcome: "at_risk", reason: `Primary goal${missed.length > 1 ? "s" : ""} not met: ${missed.map((g) => g.label).join(", ")}.` };
  }
  if (input.patience >= SAVED_MIN_PATIENCE) return { outcome: "saved", reason: `All primary goals met with patience at ${input.patience} (${SAVED_MIN_PATIENCE}+ needed).` };
  return { outcome: "at_risk", reason: `All primary goals met, but the client's patience ended at ${input.patience} (${SAVED_MIN_PATIENCE}+ needed to save the account).` };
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

export type MoneyExplanation = {
  retained: { formula: string; reason: string; rule: string };
  leaked: { formula: string; items: { text: string; costUsd: number; note: string }[]; rules: string[]; note: string };
};

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const pct = (f: number) => `${Math.round(f * 100)}%`;

/** Plain-language breakdown of the Retained and Margin leaked figures, built from the same rules that computed them. */
export function explainMoney(
  scenario: Scenario,
  input: Pick<OutcomeInput, "patience" | "redLinesCrossed" | "goals" | "commitments">,
  result: Pick<OutcomeResult, "outcome" | "retainedUsd" | "leakedUsd">,
): MoneyExplanation {
  const factor = RETAIN_FACTOR[result.outcome];
  const priced = input.commitments.filter((c) => c.costUsd > 0);
  const rate = scenario.caseFile.blendedRateUsd;
  return {
    retained: {
      formula: `${money(scenario.accountValue)} account × ${pct(factor)} (${OUTCOME_LABEL[result.outcome]}) = ${money(result.retainedUsd)}`,
      reason: decideOutcome(scenario, input).reason,
      rule: `Retained is the account's annual value weighted by how likely the client is to stay: Saved keeps ${pct(RETAIN_FACTOR.saved)}, At risk ${pct(RETAIN_FACTOR.at_risk)}, Lost ${pct(RETAIN_FACTOR.lost)}. Saved needs every primary goal met and patience of ${SAVED_MIN_PATIENCE} or more; a crossed red line or zero patience means Lost.`,
    },
    leaked: {
      formula: priced.length
        ? `${priced.map((c) => money(c.costUsd)).join(" + ")} = ${money(result.leakedUsd)}`
        : `No priced commitments = ${money(result.leakedUsd)}`,
      items: priced.map((c) => ({ text: c.text, costUsd: c.costUsd, note: c.note })),
      rules: [
        `Discount: percent off × ${money(scenario.accountValue)} account value, halved if the client gave something concrete in return (longer term, reduced scope).`,
        "Credit or refund: the amount given back.",
        `Free work: unbilled hours × $${rate}/h blended rate.`,
        `Unrealistic date: hours beyond team capacity × $${rate}/h × 1.5 overtime.`,
        "Billable change requests and tentative offers cost $0.",
        "Each promise counts once: a repeated promise is ignored and a revised discount or credit replaces the earlier one.",
      ],
      note: "Margin leaked is what you gave away to keep the client. It is a separate measure and is not subtracted from Retained.",
    },
  };
}
