import { z } from "zod";
import type { Scenario } from "@/lib/types";

export const checkProjectLogSchema = z.object({
  entryId: z.string().optional().describe("Exact log entry ID, e.g. L-07"),
  query: z.string().optional().describe("Keyword to search log entries"),
});

export function checkProjectLog(scenario: Scenario, args: z.infer<typeof checkProjectLogSchema>) {
  const log = scenario.caseFile.projectLog;
  if (args.entryId) {
    const hit = log.find((e) => e.id.toLowerCase() === args.entryId!.toLowerCase());
    return { entries: hit ? [hit] : [] };
  }
  const words = (args.query ?? "").toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  const hits = log.filter((e) => words.length === 0 || words.some((w) => `${e.date} ${e.entry}`.toLowerCase().includes(w)));
  return { entries: hits.length ? hits : log };
}
