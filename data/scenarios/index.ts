import type { Scenario } from "@/lib/types";
import { freeFeature } from "./free-feature";
import { blackFriday } from "./black-friday";
import { thirtyPercent } from "./thirty-percent";
import { missedDeadline } from "./missed-deadline";

export const SCENARIOS: Scenario[] = [freeFeature, blackFriday, thirtyPercent, missedDeadline];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function allGoals(s: Scenario) {
  return [...s.hidden.primaryGoals, ...s.hidden.secondaryGoals];
}
