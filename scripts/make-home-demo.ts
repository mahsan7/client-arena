/**
 * Builds data/homeDemo.ts: the replay on the home page, condensed from two real saved sessions, start to finish.
 *   npm run home-demo                                   # latest completed Rookie + Pro run of black-friday
 *   npm run home-demo -- --scenario black-friday --rookie ses_abc --pro ses_def
 * Reads from the session store (.data/ JSON files, or Postgres when DATABASE_URL is set).
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { SCENARIOS } from "@/data/scenarios";
import type { DemoLine, DemoNodeId, DemoScript, DemoStep } from "@/data/homeDemoTypes";
import type { EventOf, SessionEvent } from "@/lib/session/events";
import { getStore } from "@/lib/store";
import { usd } from "@/lib/utils";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

const scenarioId = arg("scenario") ?? "black-friday";
const HIGHLIGHT_TURN = Number(arg("highlight-turn") ?? 4);
const FAN_OUT: DemoNodeId[] = ["observer", "director"];

const scenario = SCENARIOS.find((s) => s.id === scenarioId);
if (!scenario) throw new Error(`Unknown scenario ${scenarioId}`);

const clip = (s: string, max = 120) => {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[,;:\s-]+$/, "")}…`;
};
const firstSentence = (s: string) => clip(s.split(/(?<=[.!?])\s/)[0] ?? s, 130);

/** The first couple of substantive sentences: skips short greetings like "Sofia, I hear you." */
function excerpt(text: string, max = 240) {
  const sentences = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
  const lead = sentences.findIndex((x) => x.length >= 35);
  const body = sentences.slice(Math.max(lead, 0));
  let out = "";
  for (const sentence of body) {
    if (out && (out + " " + sentence).length > max) break;
    out = out ? `${out} ${sentence}` : sentence;
    if (out.length >= max * 0.5) break;
  }
  return out;
}

function speakerName(speaker: "client" | "stakeholder") {
  const p = speaker === "client" ? scenario!.client : scenario!.twist.stakeholder;
  return p ? `${p.name} · ${p.role.split(",")[0]}` : speaker;
}

const leakedOf = (s: EventOf<"state_snapshot">) => Math.round(s.data.commitments.reduce((sum, c) => sum + c.costUsd, 0));

function buildSteps(events: SessionEvent[], start: { patience: number; leaked: number }) {
  const steps: DemoStep[] = [];
  const calls = new Map<string, EventOf<"tool_called">>();
  const capacity = new Map<string, EventOf<"tool_result">>();
  const refereeChecks: { citations?: { ok: boolean; checked: string[]; invalid: string[] }; leak?: { ok: boolean; hits: string[] } } = {};
  let snapshot: EventOf<"state_snapshot"> | undefined;
  let fannedOut = false;
  let rewriting = false;
  let coachCalls = 0;
  let toolEvents = 0;

  let turn = 0;
  let openerSkipped = false;
  const cur = { ...start };
  const push = (step: Omit<DemoStep, "turn">) => steps.push({ turn, ...(rewriting && !step.loop && step.line.kind === "tool" ? { ...step, loop: true } : step) });

  for (const e of events) {
    turn = e.turn;
    switch (e.type) {
      case "trainee_message":
        push({ active: ["you"], line: { from: "you", kind: "chat", name: "You", text: e.data.text } });
        break;

      case "agent_started":
        if ((e.data.agent === "director" || e.data.agent === "observer") && !fannedOut) {
          fannedOut = true;
          push({ active: FAN_OUT, line: { from: "director", kind: "graph", text: "fan-out: Observer and Director run in parallel" } });
        }
        break;

      case "director_decision":
        push({
          active: ["director"],
          line: { from: "director", kind: "decision", text: `${e.data.action}${e.data.nextSpeaker ? ` → ${e.data.nextSpeaker}` : ""} · ${firstSentence(e.data.reason)}` },
        });
        break;

      case "tool_called":
        toolEvents++;
        calls.set(e.data.callId, e);
        if (e.data.agent === "coach") coachCalls++;
        break;

      case "tool_result": {
        const call = calls.get(e.data.callId);
        const args = (call?.data.args ?? {}) as Record<string, unknown>;
        const result = e.data.result as Record<string, unknown>;
        const { agent, tool } = e.data;

        if (agent === "director") {
          // spawn_stakeholder / end_session belong to the decision beat that just ran.
          const last = [...steps].reverse().find((s) => s.line.kind === "decision");
          if (last) last.tools = (last.tools ?? 0) + 1;
        } else if (agent === "observer" && tool === "score_rubric") {
          const scores = result.scores as Record<string, number>;
          const [lowSkill, lowScore] = Object.entries(scores).sort((a, b) => a[1] - b[1])[0];
          push({
            active: FAN_OUT,
            tools: 1,
            line: { from: "observer", kind: "tool", text: `score_rubric → avg ${result.average}/4 · weakest ${lowSkill} ${lowScore}/4` },
          });
        } else if (agent === "observer" && tool === "check_capacity") {
          capacity.set(e.data.callId.replace(/_cap$/, ""), e);
        } else if (agent === "observer" && tool === "price_commitment") {
          const terms = (result.terms ?? {}) as { hours?: number; percent?: number; amountUsd?: number };
          const cost = result.costUsd as number;
          // Terms like a credit's amount only matter when they cost something; a "$5,000 cap shown" promise is free.
          const bits = [result.kind as string, terms.hours ? `${terms.hours}h` : null, cost > 0 && terms.percent ? `${terms.percent}%` : null, cost > 0 && terms.amountUsd ? usd(terms.amountUsd) : null].filter(Boolean);
          push({
            active: FAN_OUT,
            tools: capacity.has(e.data.callId) ? 2 : 1,
            line: { from: "observer", kind: "tool", text: `price_commitment(${bits.join(", ")}) → ${usd(cost)} · ${clip(String(result.note), 60)}` },
          });
        } else if ((agent === "client" || agent === "stakeholder") && tool === "check_project_log") {
          const entries = (result.entries ?? []) as { id: string }[];
          const q = String(args.entryId ?? args.query ?? "");
          push({
            active: [agent],
            tools: 1,
            line: { from: agent, kind: "tool", text: `check_project_log("${q}") → ${entries.length ? entries.map((x) => x.id).join(", ") : "no match"}` },
          });
        } else if ((agent === "client" || agent === "stakeholder") && tool === "lookup_contract") {
          const clauses = (result.clauses ?? []) as { id: string; title: string }[];
          const q = String(args.clauseId ?? args.query ?? "");
          push({
            active: [agent],
            tools: 1,
            line: { from: agent, kind: "tool", text: `lookup_contract(${q}) → ${clauses.length ? clauses.map((c) => `${c.id} ${c.title}`).join(", ") : "no match"}` },
          });
        } else if (agent === "referee" && tool === "validate_citations") {
          refereeChecks.citations = result as never;
        } else if (agent === "referee" && tool === "leak_check") {
          refereeChecks.leak = result as never;
        }
        break;
      }

      case "state_snapshot":
        snapshot = e;
        break;

      case "agent_finished": {
        if (e.data.agent === "engine" && e.data.node === "patienceEngine") {
          const out = e.data.output as { patience: number; delta: number; mood: string };
          const leaked = snapshot ? leakedOf(snapshot) : cur.leaked;
          const leakNote = leaked !== cur.leaked ? ` · leaked ${usd(cur.leaked)} → ${usd(leaked)}` : "";
          push({
            active: ["engine"],
            patience: out.patience,
            leaked,
            line: { from: "engine", kind: "graph", text: `join → patience ${cur.patience} → ${out.patience} · ${out.mood}${leakNote}` },
          });
          cur.patience = out.patience;
          cur.leaked = leaked;
        } else if (e.data.agent === "referee") {
          const out = e.data.output as { approved: boolean; reason: string };
          const cited = refereeChecks.citations?.checked ?? [];
          const check = `validate_citations(${cited.join(", ")})`;
          if (out.approved) {
            push({ active: ["referee"], tools: 2, loop: false, line: { from: "referee", kind: "ok", text: `${check} ✓ · leak_check ✓ approved` } });
            rewriting = false;
          } else {
            const invalid = refereeChecks.citations?.invalid ?? [];
            const why = invalid.length ? `invented citation ${invalid.join(", ")}` : clip(out.reason, 70);
            push({ active: ["referee"], tools: 2, loop: true, line: { from: "referee", kind: "reject", text: `${check} ✗ ${why} → rewrite 1/1` } });
            rewriting = true;
          }
          delete refereeChecks.citations;
          delete refereeChecks.leak;
        }
        break;
      }

      case "stakeholder_joined":
        push({
          active: ["stakeholder"],
          line: { from: "stakeholder", kind: "graph", text: `route → ${e.data.name}, ${e.data.role.split(",")[0]}: the agent the Director just spawned` },
        });
        break;

      case "client_message":
        // The very first message is the opener shown before the replay starts.
        if (!openerSkipped) {
          openerSkipped = true;
          break;
        }
        push({
          active: [e.data.speaker],
          line: { from: e.data.speaker, kind: "chat", name: speakerName(e.data.speaker), text: e.data.text },
        });
        break;

      case "coach_tip":
        push({
          active: ["coach"],
          tools: coachCalls || 1,
          line: { from: "coach", kind: "tool", text: `search_playbook → ${e.data.technique}: ${clip(e.data.tip, 150)}` },
        });
        coachCalls = 0;
        break;

      default:
        break;
    }
  }
  return { steps, toolEvents };
}

async function pick(mode: "watch-rookie" | "watch-pro", explicit?: string) {
  const store = getStore();
  if (explicit) {
    const found = await store.get(explicit);
    if (!found) throw new Error(`Session ${explicit} not found`);
    return found;
  }
  const { items } = await store.list({ scenarioId, mode, limit: 20 });
  const latest = items.find((s) => s.status === "completed" && s.outcome && s.turns >= 3);
  if (!latest) throw new Error(`No completed ${mode} session of ${scenarioId}`);
  const found = await store.get(latest.id);
  if (!found) throw new Error(`Session ${latest.id} vanished`);
  return found;
}

async function build(persona: "rookie" | "pro", explicit?: string): Promise<DemoScript> {
  const { meta, events } = await pick(persona === "rookie" ? "watch-rookie" : "watch-pro", explicit);
  const opener = events.find((e): e is EventOf<"client_message"> => e.type === "client_message");
  const debrief = events.find((e): e is EventOf<"debrief_ready"> => e.type === "debrief_ready")?.data.report;
  const ended = events.findIndex((e) => e.type === "session_ended");
  if (!opener || !debrief || ended < 0) throw new Error(`${meta.id} is missing the opener, the end or the debrief`);

  // From the opener to the end of the call. The debrief is shown as the verdict.
  const played = events.slice(0, ended).filter((e) => e.seq >= opener.seq);
  const start = { patience: scenario!.initialPatience, leaked: 0 };
  const { steps, toolEvents } = buildSteps(played, start);
  const counted = steps.reduce((n, s) => n + (s.tools ?? 0), 0);
  console.log(`${persona}: ${meta.id} · ${meta.model ?? "unknown model"} · ${steps.length} beats over ${meta.turns} turns · ${counted}/${toolEvents} tool calls shown`);

  const reply = events.find((e): e is EventOf<"trainee_message"> => e.type === "trainee_message" && e.turn === HIGHLIGHT_TURN);
  if (!reply) throw new Error(`${meta.id} has no trainee reply on turn ${HIGHLIGHT_TURN}`);

  const headline = debrief.headline.replace(/[.\s]+$/, "");
  return {
    id: persona,
    tab: persona === "rookie" ? "Rookie reply" : "Pro reply",
    turns: meta.turns,
    ...start,
    opener: { from: opener.data.speaker, kind: "chat", name: speakerName(opener.data.speaker), text: opener.data.text },
    steps,
    verdict: {
      tone: persona === "rookie" ? "bad" : "good",
      text: `${headline}. ${usd(debrief.leakedUsd)} leaked over ${meta.turns} turns.`,
    },
    highlight: { turn: HIGHLIGHT_TURN, excerpt: excerpt(reply.data.text) },
    result: { outcome: debrief.outcome, retainedUsd: debrief.retainedUsd, leakedUsd: debrief.leakedUsd, overallScore: debrief.overallScore },
    source: { sessionId: meta.id, scenario: scenario!.title, model: meta.model },
  };
}

async function main() {
  const rookie = await build("rookie", arg("rookie"));
  const pro = await build("pro", arg("pro"));
  const src = `// Generated by scripts/make-home-demo.ts from two real saved sessions. Do not edit by hand.
import type { DemoScript } from "./homeDemoTypes";

export const HOME_DEMO: DemoScript[] = ${JSON.stringify([rookie, pro], null, 2)};
`;
  writeFileSync(path.join(process.cwd(), "data", "homeDemo.ts"), src);
  console.log("Wrote data/homeDemo.ts");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
