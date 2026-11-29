import { END, START, StateGraph, type LangGraphRunnableConfig } from "@langchain/langgraph";
import { getScenario } from "@/data/scenarios";
import type { AgentCtx } from "@/lib/agents/common";
import { analyzeMoments, goalReveal, writeReport, writeRewrites } from "@/lib/agents/debrief";
import { computeOutcome } from "@/lib/engine/outcome";
import type { DraftEvent } from "@/lib/session/events";
import type { Debrief } from "@/lib/types";
import { DebriefAnnotation, type DebriefGraphState } from "./state";

function ctxFor(state: DebriefGraphState, config: LangGraphRunnableConfig): AgentCtx {
  return { scenario: getScenario(state.session.scenarioId)!, state: state.session, emit: (e: DraftEvent) => config.writer?.(e) };
}

async function outcomeEngineNode(state: DebriefGraphState, config: LangGraphRunnableConfig) {
  const ctx = ctxFor(state, config);
  const started = Date.now();
  ctx.emit({ type: "agent_started", data: { agent: "engine", node: "outcomeEngine", label: "Outcome engine (code)" } });
  ctx.emit({ type: "tool_called", data: { agent: "debrief", tool: "compute_outcome", args: { patience: state.session.patience, commitments: state.session.commitments.length }, callId: "outcome" } });
  const s = state.session;
  const out = computeOutcome(ctx.scenario, { patience: s.patience, redLinesCrossed: s.redLinesCrossed, goals: s.goals, commitments: s.commitments, rubric: s.rubric });
  ctx.emit({ type: "tool_result", data: { agent: "debrief", tool: "compute_outcome", result: out, callId: "outcome" } });
  ctx.emit({
    type: "agent_finished",
    data: { agent: "engine", node: "outcomeEngine", status: "ok", summary: `${out.outcome}: retained $${out.retainedUsd.toLocaleString()}, leaked $${out.leakedUsd.toLocaleString()}`, output: out, durationMs: Date.now() - started },
  });
  return { outcomeOut: out };
}

async function momentsNode(state: DebriefGraphState, config: LangGraphRunnableConfig) {
  return { momentsOut: await analyzeMoments(ctxFor(state, config)) };
}

async function rewriteNode(state: DebriefGraphState, config: LangGraphRunnableConfig) {
  return { rewritesOut: await writeRewrites(ctxFor(state, config), state.momentsOut!) };
}

async function reportNode(state: DebriefGraphState, config: LangGraphRunnableConfig) {
  return { reportOut: await writeReport(ctxFor(state, config), state.outcomeOut!, state.momentsOut!) };
}

async function assembleNode(state: DebriefGraphState, config: LangGraphRunnableConfig) {
  const ctx = ctxFor(state, config);
  const o = state.outcomeOut!;
  const m = state.momentsOut!;
  const r = state.rewritesOut!;
  const rep = state.reportOut!;
  const hasTurns = state.session.rubric.length > 0;
  // With a single trainee turn (or if both picks land on the same turn) a reply can't be both best and weakest.
  // Show it once, labelled by how it actually scored.
  const sameTurn = hasTurns && m.bestTurn === m.worstTurn;
  let showBest = hasTurns && Boolean(r.best);
  let showWorst = hasTurns && Boolean(r.worst);
  if (sameTurn) {
    const scores = Object.values(state.session.rubric.find((x) => x.turn === m.bestTurn)?.scores ?? {});
    const avgScore = scores.reduce((a, b) => a + b, 0) / (scores.length || 1);
    if (avgScore >= 2) showWorst = false;
    else showBest = false;
  }
  const debrief: Debrief = {
    outcome: o.outcome,
    retainedUsd: o.retainedUsd,
    leakedUsd: o.leakedUsd,
    overallScore: o.overallScore,
    skillAverages: o.skillAverages,
    headline: rep.headline,
    summary: rep.summary,
    keyMoments: m.keyMoments,
    best: showBest ? { turn: m.bestTurn, text: r.best, why: m.bestWhy, proRewrite: r.bestRewrite } : undefined,
    worst: showWorst ? { turn: m.worstTurn, text: r.worst, why: m.worstWhy, proRewrite: r.worstRewrite } : undefined,
    strengths: rep.strengths,
    improvements: rep.improvements,
    nextScenario: { id: rep.nextScenarioId, reason: rep.nextScenarioReason },
    managerNote: rep.managerNote,
    hiddenAgenda: { summary: ctx.scenario.hidden.summary, goals: goalReveal(ctx), variation: state.session.plan?.variation ?? "" },
  };
  ctx.emit({ type: "debrief_ready", data: { report: debrief } });
  return { debriefOut: debrief };
}

export const debriefGraph = new StateGraph(DebriefAnnotation)
  .addNode("outcomeEngine", outcomeEngineNode)
  .addNode("momentsAnalyst", momentsNode)
  .addNode("rewriteAgent", rewriteNode)
  .addNode("reportWriter", reportNode)
  .addNode("assemble", assembleNode)
  .addEdge(START, "outcomeEngine")
  .addEdge(START, "momentsAnalyst")
  .addEdge("momentsAnalyst", "rewriteAgent")
  .addEdge(["outcomeEngine", "momentsAnalyst"], "reportWriter")
  .addEdge(["rewriteAgent", "reportWriter"], "assemble")
  .addEdge("assemble", END)
  .compile();
