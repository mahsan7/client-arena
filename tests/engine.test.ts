import { describe, expect, it } from "vitest";
import { getScenario } from "@/data/scenarios";
import { computeOutcome, decideOutcome, explainMoney } from "@/lib/engine/outcome";
import { computePatience, moodFor } from "@/lib/engine/patience";

const scenario = getScenario("free-feature")!;
const flat = { empathy: 2, clarity: 2, ownership: 2, solution: 2, commercial: 2 };

describe("patience engine", () => {
  it("leaves patience unchanged for an average reply with no triggers", () => {
    const r = computePatience(scenario, { current: 55, scores: flat, triggerIds: [], goalsAdvanced: 0 });
    expect(r.patience).toBe(55);
    expect(r.delta).toBe(0);
  });

  it("applies (avg − 2) × 6 + trigger deltas + 8 × goals", () => {
    const great = { empathy: 4, clarity: 4, ownership: 4, solution: 4, commercial: 4 };
    const r = computePatience(scenario, { current: 50, scores: great, triggerIds: ["options", "acknowledge"], goalsAdvanced: 1 });
    expect(r.breakdown).toEqual({ rubric: 12, triggers: 14, goals: 8 });
    expect(r.patience).toBe(84);
    expect(r.mood).toBe("cooperative");
  });

  it("clamps to 0–100 and ignores unknown triggers", () => {
    const zero = { empathy: 0, clarity: 0, ownership: 0, solution: 0, commercial: 0 };
    expect(computePatience(scenario, { current: 10, scores: zero, triggerIds: ["blame", "nope"], goalsAdvanced: 0 }).patience).toBe(0);
    const max = { empathy: 4, clarity: 4, ownership: 4, solution: 4, commercial: 4 };
    expect(computePatience(scenario, { current: 95, scores: max, triggerIds: [], goalsAdvanced: 2 }).patience).toBe(100);
  });

  it("maps patience to mood bands", () => {
    expect(moodFor(70)).toBe("cooperative");
    expect(moodFor(69)).toBe("guarded");
    expect(moodFor(40)).toBe("guarded");
    expect(moodFor(39)).toBe("angry");
    expect(moodFor(15)).toBe("angry");
    expect(moodFor(14)).toBe("ready to walk");
  });
});

describe("outcome engine", () => {
  const allPrimary = { sso_plan: true, launch_safe: true };

  it("is lost on a red line even with goals met", () => {
    expect(decideOutcome(scenario, { patience: 90, redLinesCrossed: ["insult"], goals: allPrimary }).outcome).toBe("lost");
  });

  it("is lost when patience hits zero", () => {
    expect(decideOutcome(scenario, { patience: 0, redLinesCrossed: [], goals: allPrimary }).outcome).toBe("lost");
  });

  it("is saved when all primary goals are met and patience ≥ 40", () => {
    expect(decideOutcome(scenario, { patience: 40, redLinesCrossed: [], goals: allPrimary }).outcome).toBe("saved");
  });

  it("is at risk when a primary goal is missing or patience < 40", () => {
    expect(decideOutcome(scenario, { patience: 80, redLinesCrossed: [], goals: { sso_plan: true } }).outcome).toBe("at_risk");
    expect(decideOutcome(scenario, { patience: 39, redLinesCrossed: [], goals: allPrimary }).outcome).toBe("at_risk");
  });

  it("computes retained and leaked dollars and the overall score", () => {
    const r = computeOutcome(scenario, {
      patience: 30,
      redLinesCrossed: [],
      goals: allPrimary,
      commitments: [
        { text: "free SSO", kind: "free_work", costUsd: 9360, note: "" },
        { text: "billable CR", kind: "billable", costUsd: 0, note: "" },
      ],
      rubric: [{ turn: 1, scores: { empathy: 4, clarity: 4, ownership: 4, solution: 4, commercial: 4 }, evidence: "" }],
    });
    expect(r.outcome).toBe("at_risk");
    expect(r.retainedUsd).toBe(90_000);
    expect(r.leakedUsd).toBe(9360);
    expect(r.overallScore).toBe(100);
  });

  it("explains retained and leaked with the missed goal and each priced commitment", () => {
    const tp = getScenario("thirty-percent")!;
    const input = {
      patience: 100,
      redLinesCrossed: [],
      goals: { defensible: true, long_term: true },
      commitments: [
        { text: "Squad B part-time", kind: "other" as const, costUsd: 0, note: "No direct cost" },
        { text: "24 months at 10% off", kind: "discount" as const, costUsd: 16_000, note: "10% off, half offset by: 24-month term" },
      ],
      rubric: [],
    };
    const e = explainMoney(tp, input, computeOutcome(tp, input));
    expect(e.retained.formula).toBe("$320,000 account × 50% (At risk) = $160,000");
    expect(e.retained.reason).toBe("Primary goal not met: Path to ~15% savings.");
    expect(e.leaked.formula).toBe("$16,000 = $16,000");
    expect(e.leaked.items.map((i) => i.text)).toEqual(["24 months at 10% off"]);
  });
});
