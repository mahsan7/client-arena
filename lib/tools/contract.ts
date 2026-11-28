import { z } from "zod";
import type { Scenario } from "@/lib/types";

export const lookupContractSchema = z.object({
  clauseId: z.string().optional().describe("Exact clause ID, e.g. SOW-2.4"),
  query: z.string().optional().describe("Keyword to search clause titles and text"),
});

export function lookupContract(scenario: Scenario, args: z.infer<typeof lookupContractSchema>) {
  const clauses = scenario.caseFile.clauses;
  if (args.clauseId) {
    const hit = clauses.find((c) => c.id.toLowerCase() === args.clauseId!.toLowerCase());
    return hit ? { clauses: [hit] } : { clauses: [], note: `No clause ${args.clauseId}. Valid IDs: ${clauses.map((c) => c.id).join(", ")}` };
  }
  const q = (args.query ?? "").toLowerCase();
  const words = q.split(/\W+/).filter((w) => w.length > 2);
  const hits = clauses.filter((c) => {
    const hay = `${c.title} ${c.text}`.toLowerCase();
    return words.length === 0 || words.some((w) => hay.includes(w));
  });
  return { clauses: hits.length ? hits : clauses };
}

export const requestEscalationSchema = z.object({
  reason: z.string().describe("Why you want to bring in someone more senior"),
});

export function requestEscalation(args: z.infer<typeof requestEscalationSchema>) {
  return { recorded: true, reason: args.reason, note: "The Director has been notified and may bring a stakeholder into the call." };
}
