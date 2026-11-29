import { END, START, StateGraph, type LangGraphRunnableConfig } from "@langchain/langgraph";
import { getScenario } from "@/data/scenarios";
import { clientReply } from "@/lib/agents/client";
import { coachTip } from "@/lib/agents/coach";
import { type AgentCtx, withAgent } from "@/lib/agents/common";
import { MAX_TURNS, directTurn } from "@/lib/agents/director";
import { observeTurn } from "@/lib/agents/observer";
import { refereeCheck } from "@/lib/agents/referee";
import { stakeholderReply } from "@/lib/agents/stakeholder";
import { computePatience } from "@/lib/engine/patience";
import { mergeCommitments } from "@/lib/tools/commitments";
import type { Emit } from "@/lib/llm";
import type { DraftEvent } from "@/lib/session/events";
import type { SessionState } from "@/lib/session/reducer";
import type { EndReason } from "@/lib/types";
import { TurnAnnotation, type TurnGraphState } from "./state";

const MAX_REWRITES = 1;

const emitter = (config: LangGraphRunnableConfig): Emit => (e: DraftEvent) => config.writer?.(e);

function ctxFor(state: TurnGraphState, config: LangGraphRunnableConfig, session?: SessionState): AgentCtx {
  const scenario = getScenario(state.session.scenarioId);
  if (!scenario) throw new Error(`Unknown scenario ${state.session.scenarioId}`);
  return { scenario, state: session ?? state.session, emit: emitter(config) };
}

async function observerNode(state: TurnGraphState, config: LangGraphRunnableConfig) {
  return { observation: await observeTurn(ctxFor(state, config), state.traineeMessage) };
}

async function directorNode(state: TurnGraphState, config: LangGraphRunnableConfig) {
  const ctx = ctxFor(state, config);
  const decision = await directTurn(ctx, state.traineeMessage);
  const { scenario, emit } = ctx;
  const turn = state.session.turn + 1;
  const toolCall = (tool: string, args: unknown, result: unknown) => {
    emit({ type: "tool_called", data: { agent: "director", tool, args, callId: `${tool}_${turn}` } });
    emit({ type: "tool_result", data: { agent: "director", tool, result, callId: `${tool}_${turn}` } });
  };
  emit({ type: "director_decision", data: { action: decision.action, reason: decision.reason, nextSpeaker: decision.nextSpeaker } });
  if (decision.action === "spawn" && scenario.twist.stakeholder) {
    const sh = scenario.twist.stakeholder;
    toolCall("spawn_stakeholder", { name: sh.name, role: sh.role }, { joined: true });
    emit({ type: "twist_fired", data: { text: scenario.twist.text } });
    emit({ type: "stakeholder_joined", data: { name: sh.name, role: sh.role } });
  } else if (decision.action === "twist") {
    toolCall("inject_twist", { text: scenario.twist.text }, { fired: true, document: scenario.twist.document?.title });
    emit({ type: "twist_fired", data: { text: scenario.twist.text, document: scenario.twist.document } });
  } else if (decision.action === "end") {
    toolCall("end_session", { reason: decision.reason }, { ending: true });
  }
  return { decision };
}

/** Plain code, no LLM: waits for Observer and Director, then computes patience, mood and whether the session is over. */
async function patienceEngineNode(state: TurnGraphState, config: LangGraphRunnableConfig) {
  const ctx = ctxFor(state, config);
  const { scenario, emit } = ctx;
  const started = Date.now();
  emit({ type: "agent_started", data: { agent: "engine", node: "patienceEngine", label: "Patience engine (code)" } });

  const s = state.session;
  const obs = state.observation!;
  const dec = state.decision!;
  const turn = s.turn + 1;

  const goals = { ...s.goals };
  for (const id of obs.goalsAdvanced) goals[id] = true;
  const result = computePatience(scenario, { current: s.patience, scores: obs.scores, triggerIds: obs.triggers, goalsAdvanced: obs.goalsAdvanced.length });
  const redLinesCrossed = [...new Set([...s.redLinesCrossed, ...obs.redLinesCrossed])];
  const commitments = mergeCommitments(s.commitments, obs.commitments);
  const rubric = [...s.rubric, { turn, scores: obs.scores, evidence: obs.evidence }];
  const patienceHistory = [...s.patienceHistory, result.patience];
  const triggersHit = [...s.triggersHit, ...obs.triggers];

  let endReason: EndReason | undefined;
  if (obs.redLinesCrossed.length) endReason = "red_line";
  else if (result.patience <= 0) endReason = "patience_zero";
  else if (dec.action === "end") endReason = "resolved";
  else if (turn >= MAX_TURNS) endReason = "turn_cap";

  const twistNow = dec.action === "spawn" || dec.action === "twist";
  const sh = scenario.twist.stakeholder;
  const working: SessionState = {
    ...s,
    turn,
    transcript: [
      ...s.transcript,
      { speaker: "trainee", text: state.traineeMessage, turn },
      ...(twistNow ? [{ speaker: "system" as const, text: scenario.twist.text, turn }] : []),
    ],
    patience: result.patience,
    patienceDelta: result.delta,
    patienceHistory,
    mood: result.mood,
    goals,
    triggersHit,
    redLinesCrossed,
    commitments,
    rubric,
    twistFired: s.twistFired || twistNow,
    activeStakeholder: dec.action === "spawn" && sh ? { name: sh.name, role: sh.role } : s.activeStakeholder,
    documents: dec.action === "twist" && scenario.twist.document ? [...s.documents, scenario.twist.document] : s.documents,
  };

  emit({
    type: "state_snapshot",
    data: { patience: result.patience, patienceDelta: result.delta, mood: result.mood, goals, triggersHit, redLinesCrossed, commitments, rubric, patienceHistory },
  });
  emit({
    type: "agent_finished",
    data: {
      agent: "engine",
      node: "patienceEngine",
      status: "ok",
      summary: `Patience ${s.patience} → ${result.patience} (${result.delta >= 0 ? "+" : ""}${result.delta}: rubric ${result.breakdown.rubric}, triggers ${result.breakdown.triggers}, goals ${result.breakdown.goals}) · ${result.mood}${endReason ? ` · ending: ${endReason}` : ""}`,
      output: { ...result, endReason },
      durationMs: Date.now() - started,
    },
  });

  return { turnResult: { patience: result.patience, delta: result.delta, mood: result.mood, endReason }, working, rewrites: 0, feedback: undefined };
}

function speakerNode(speaker: "client" | "stakeholder") {
  return async (state: TurnGraphState, config: LangGraphRunnableConfig) => {
    const working = state.working!;
    const ctx = ctxFor(state, config, working);
    const tr = state.turnResult!;
    const persona = speaker === "stakeholder" && ctx.scenario.twist.stakeholder ? ctx.scenario.twist.stakeholder : ctx.scenario.client;
    const opts = {
      mood: tr.mood,
      patience: tr.patience,
      feedback: state.feedback,
      closing: tr.endReason,
      joining: speaker === "stakeholder" && state.decision?.action === "spawn" && !state.feedback,
    };
    const reply = await withAgent(
      ctx.emit,
      { agent: speaker, node: speaker, label: `${persona.name} ${state.feedback ? "rewrites the reply" : "replies"}` },
      async () => {
        const r = speaker === "stakeholder" ? await stakeholderReply(ctx, opts) : await clientReply(ctx, { ...opts, speaker });
        return { output: r, summary: r.intent };
      },
      () => ({ output: { text: "Sorry, say that again? I want to be sure I understand exactly what you're proposing.", citedClauses: [], intent: "fallback" }, summary: "Fallback line used" }),
    );
    return { draft: { speaker, reply } };
  };
}

async function refereeNode(state: TurnGraphState, config: LangGraphRunnableConfig) {
  const working = state.working!;
  const ctx = ctxFor(state, config, working);
  const draft = state.draft!;
  const verdict = await refereeCheck(ctx, draft.reply, state.traineeMessage, state.rewrites > 0);
  if (!verdict.approved && state.rewrites < MAX_REWRITES) {
    ctx.emit({ type: "critic_rejected", data: { reason: verdict.reason, target: draft.speaker, draft: draft.reply.text } });
    return { feedback: verdict.reason, rewrites: state.rewrites + 1, approved: undefined };
  }
  const persona = draft.speaker === "stakeholder" && ctx.scenario.twist.stakeholder ? ctx.scenario.twist.stakeholder : ctx.scenario.client;
  const approved = { speaker: draft.speaker, name: persona.name, text: draft.reply.text.trim(), mood: state.turnResult!.mood };
  ctx.emit({ type: "client_message", data: approved });
  return { approved, feedback: undefined };
}

async function coachNode(state: TurnGraphState, config: LangGraphRunnableConfig) {
  const working = state.working!;
  const a = state.approved!;
  const session: SessionState = { ...working, transcript: [...working.transcript, { speaker: a.speaker, name: a.name, text: a.text, mood: a.mood, turn: working.turn }] };
  const ctx = ctxFor(state, config, session);
  const tip = await coachTip(ctx);
  if (tip) ctx.emit({ type: "coach_tip", data: tip });
  return { tip };
}

function routeSpeaker(state: TurnGraphState): "client" | "stakeholder" {
  return state.working?.activeStakeholder && state.decision?.nextSpeaker === "stakeholder" ? "stakeholder" : "client";
}

function routeAfterReferee(state: TurnGraphState): "client" | "stakeholder" | "coach" | typeof END {
  if (!state.approved) return state.draft!.speaker;
  return state.turnResult?.endReason ? END : "coach";
}

export const turnGraph = new StateGraph(TurnAnnotation)
  .addNode("observer", observerNode)
  .addNode("director", directorNode)
  .addNode("patienceEngine", patienceEngineNode)
  .addNode("client", speakerNode("client"))
  .addNode("stakeholder", speakerNode("stakeholder"))
  .addNode("referee", refereeNode)
  .addNode("coach", coachNode)
  .addEdge(START, "observer")
  .addEdge(START, "director")
  .addEdge(["observer", "director"], "patienceEngine")
  .addConditionalEdges("patienceEngine", routeSpeaker, ["client", "stakeholder"])
  .addEdge("client", "referee")
  .addEdge("stakeholder", "referee")
  .addConditionalEdges("referee", routeAfterReferee, ["client", "stakeholder", "coach", END])
  .addEdge("coach", END)
  .compile();
