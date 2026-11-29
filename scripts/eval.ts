/**
 * Agent eval: plays Rookie and Pro through every scenario and asserts Pro ends with a better outcome.
 *   npm run eval
 *   npm run eval -- --scenario thirty-percent
 *   npm run eval -- --concurrency 2     (sessions run at once; default 3, lower it if the LLM proxy rate-limits)
 */
import { SCENARIOS } from "@/data/scenarios";
import type { TraineePersona } from "@/lib/agents/trainee";
import type { SessionEvent } from "@/lib/session/events";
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

const started = Date.now();
const clock = () => {
  const s = Math.round((Date.now() - started) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
const log = (tag: string, msg: string) => console.log(`[${clock()}] ${tag.padEnd(30)} ${msg}`);

type Row = { scenario: string; persona: TraineePersona; outcome: string; score: number; retained: number; leaked: number; turns: number; critic: number; seconds: number };

async function runOne(scenario: string, persona: TraineePersona): Promise<{ row: Row; debrief: Debrief }> {
  const tag = `${scenario}/${persona}`;
  const t0 = Date.now();
  let patience: number | undefined;
  log(tag, "started");
  const onEvent = (e: SessionEvent) => {
    if (e.type === "state_snapshot") patience = e.data.patience;
    else if (e.type === "turn_completed") log(tag, `turn ${e.data.turn}/6 done · patience ${patience ?? "?"}`);
    else if (e.type === "session_ended") log(tag, `ended (${e.data.reason}) · writing debrief`);
    else if (e.type === "agent_finished" && e.data.status !== "ok") log(tag, `${e.data.agent} ${e.data.status}: ${e.data.summary}`);
    else if (e.type === "error") log(tag, `error in ${e.data.agent}: ${e.data.message}`);
  };
  const run = await simulateSession(scenario, persona, onEvent);
  const d = run.state.debrief;
  if (!d) throw new Error(`${tag}: no debrief`);
  const seconds = Math.round((Date.now() - t0) / 1000);
  log(tag, `done in ${seconds}s · ${d.outcome} · score ${d.overallScore} · leaked $${d.leakedUsd.toLocaleString()}`);
  return {
    debrief: d,
    row: {
      scenario,
      persona,
      outcome: d.outcome,
      score: d.overallScore,
      retained: d.retainedUsd,
      leaked: d.leakedUsd,
      turns: run.state.turn,
      critic: run.events.filter((e) => e.type === "critic_rejected").length,
      seconds,
    },
  };
}

/** Runs tasks with at most `limit` in flight, keeping results in input order. */
async function pool<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

async function main() {
  const only = arg("scenario");
  const concurrency = Math.max(1, Number(arg("concurrency") ?? 3) || 3);
  const scenarios = SCENARIOS.filter((x) => !only || x.id === only);
  if (!scenarios.length) throw new Error(`Unknown scenario: ${only}`);

  const jobs = scenarios.flatMap((s) => (["rookie", "pro"] as const).map((persona) => ({ scenario: s.id, persona })));
  console.log(`Running ${jobs.length} sessions (${scenarios.length} scenarios × Rookie and Pro), ${concurrency} at a time. Each takes about a minute.\n`);
  const results = await pool(
    jobs.map((j) => () => runOne(j.scenario, j.persona)),
    concurrency,
  );

  console.log("");
  let failures = 0;
  for (const s of scenarios) {
    const pick = (p: TraineePersona) => results[jobs.findIndex((j) => j.scenario === s.id && j.persona === p)].debrief;
    const pro = pick("pro");
    const rookie = pick("rookie");
    const ok = proIsBetter(pro, rookie);
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${s.id}: pro ${pro.outcome}/${pro.overallScore} vs rookie ${rookie.outcome}/${rookie.overallScore}`);
  }
  console.table(results.map((r) => r.row));
  console.log(`Total time ${clock()}`);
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
