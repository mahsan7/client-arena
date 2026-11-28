import { z } from "zod";
import type { Scenario } from "@/lib/types";

export const checkCapacitySchema = z.object({
  hours: z.number().describe("Engineering hours the commitment needs"),
  weeks: z.number().describe("Weeks available until the promised date"),
});

export function checkCapacity(scenario: Scenario, args: z.infer<typeof checkCapacitySchema>) {
  const spare = scenario.caseFile.capacity.reduce((s, r) => s + r.hoursPerWeek, 0);
  const weeks = Math.max(0, args.weeks);
  const available = Math.round(spare * weeks);
  const shortfall = Math.max(0, Math.round(args.hours - available));
  return { feasible: shortfall === 0, availableHours: available, neededHours: Math.round(args.hours), shortfallHours: shortfall };
}
