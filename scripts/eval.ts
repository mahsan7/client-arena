/**
 * Agent eval: plays Rookie and Pro through every scenario and asserts Pro ends with a better outcome.
 *   npm run eval
 *   npm run eval -- --scenario thirty-percent
 */
import { SCENARIOS } from "@/data/scenarios";
import { simulateSession } from "@/lib/session/simulate";
import type { Debrief } from "@/lib/types";

const RANK = { lost: 0, at_risk: 1, saved: 2 } as const;
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

function proIsBetter(pro: Debrief, rookie: Debrief) {
  if (RANK[pro.outcome] !== RANK[rookie.outcome]) return RANK[pro.outcome] > RANK[rookie.outcome];
  if (pro.overallScore !== rookie.overallScore) return pro.overallScore > rookie.overallScore;
  return pro.leakedUsd <= rookie.leakedUsd;
}

async function main() {
  const only = arg("scenario");
  const rows: { scenario: string; persona: string; outcome: string; score: number; retained: number; leaked: number; turns: number; critic: number }[] = [];
  let failures = 0;
  for (const s of SCENARIOS.filter((x) => !only || x.id === only)) {
    const results: Record<string, Debrief> = {};
    for (const persona of ["rookie", "pro"] as const) {
      const run = await simulateSession(s.id, persona);
      const d = run.state.debrief;
      if (!d) throw new Error(`${s.id}/${persona}: no debrief`);
      results[persona] = d;
      rows.push({
        scenario: s.id,
        persona,
        outcome: d.outcome,
        score: d.overallScore,
        retained: d.retainedUsd,
        leaked: d.leakedUsd,
        turns: run.state.turn,
        critic: run.events.filter((e) => e.type === "critic_rejected").length,
      });
    }
    const ok = proIsBetter(results.pro, results.rookie);
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${s.id}: pro ${results.pro.outcome}/${results.pro.overallScore} vs rookie ${results.rookie.outcome}/${results.rookie.overallScore}`);
  }
  console.table(rows);
  if (failures) {
    console.error(`${failures} scenario(s) where Pro did not beat Rookie`);
    process.exit(1);
  }
  console.log("All scenarios: Pro beat Rookie.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
