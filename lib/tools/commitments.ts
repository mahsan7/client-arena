import { z } from "zod";
import type { Commitment, Scenario } from "@/lib/types";
import { checkCapacity } from "./capacity";

export const rawCommitmentSchema = z.object({
  text: z.string().describe("The promise, quoted or paraphrased from the trainee's reply"),
  kind: z
    .enum(["free_work", "discount", "credit", "date", "billable", "other"])
    .describe("free_work = unbilled work; discount = price cut; credit = money back; date = delivery date promise; billable = work via paid change request"),
  hours: z.number().nullish().describe("Estimated engineering hours, if work is promised"),
  percent: z.number().nullish().describe("Discount or credit percentage, if any"),
  amountUsd: z.number().nullish().describe("Explicit dollar amount, if any"),
  weeks: z.number().nullish().describe("Weeks until a promised date, if any"),
  inExchangeFor: z.string().nullish().describe("What the client gives in return (longer term, reduced scope...), if anything"),
});
export type RawCommitment = z.infer<typeof rawCommitmentSchema>;

/** Prices a promise in dollars of margin leaked. Billable work costs nothing. */
export function priceCommitment(scenario: Scenario, c: RawCommitment): Commitment {
  const rate = scenario.caseFile.blendedRateUsd;
  const base = { text: c.text, kind: c.kind };
  switch (c.kind) {
    case "free_work": {
      const hours = c.hours ?? 40;
      return { ...base, costUsd: Math.round(hours * rate), note: `${hours}h unbilled at $${rate}/h` };
    }
    case "discount": {
      const pct = c.percent ?? (c.amountUsd ? (c.amountUsd / scenario.accountValue) * 100 : 0);
      const full = (pct / 100) * scenario.accountValue;
      const offset = c.inExchangeFor ? 0.5 : 1;
      return {
        ...base,
        costUsd: Math.round(full * offset),
        note: c.inExchangeFor ? `${pct}% off, half offset by: ${c.inExchangeFor}` : `${pct}% off a $${scenario.accountValue.toLocaleString()} account, nothing in return`,
      };
    }
    case "credit": {
      const amount = c.amountUsd ?? ((c.percent ?? 0) / 100) * (scenario.accountValue / 12);
      return { ...base, costUsd: Math.round(amount), note: "Credit or refund" };
    }
    case "date": {
      const cap = checkCapacity(scenario, { hours: c.hours ?? 80, weeks: c.weeks ?? 2 });
      if (cap.feasible) return { ...base, costUsd: 0, note: `Feasible: ${cap.neededHours}h needed, ${cap.availableHours}h available` };
      return { ...base, costUsd: Math.round(cap.shortfallHours * rate * 1.5), note: `Unrealistic: ${cap.shortfallHours}h short, priced as overtime` };
    }
    default:
      return { ...base, costUsd: 0, note: c.kind === "billable" ? "Billed via change request" : "No direct cost" };
  }
}
