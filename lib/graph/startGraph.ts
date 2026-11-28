import { END, START, StateGraph, type LangGraphRunnableConfig } from "@langchain/langgraph";
import { getScenario } from "@/data/scenarios";
import { clientReply } from "@/lib/agents/client";
import { coachTip } from "@/lib/agents/coach";
import { type AgentCtx, withAgent } from "@/lib/agents/common";
import { planSession } from "@/lib/agents/director";
import { moodFor } from "@/lib/engine/patience";
import type { DraftEvent } from "@/lib/session/events";
import type { SessionState } from "@/lib/session/reducer";
import { SCHEMA_VERSION } from "@/lib/session/events";
import { StartAnnotation, type StartGraphState } from "./state";

function ctxFor(state: StartGraphState, config: LangGraphRunnableConfig, session?: SessionState): AgentCtx {
  const scenario = getScenario(state.session.scenarioId)!;
  return { scenario, state: session ?? state.session, emit: (e: DraftEvent) => config.writer?.(e) };
}

async function planNode(state: StartGraphState, config: LangGraphRunnableConfig) {
  const ctx = ctxFor(state, config);
  const plan = await planSession(ctx);
  const s = state.session;
  ctx.emit({
    type: "session_started",
    data: {
      sessionId: s.sessionId,
      scenarioId: s.scenarioId,
      mode: s.mode,
      scenarioVersion: ctx.scenario.version ?? SCHEMA_VERSION,
      plan,
      initialPatience: ctx.scenario.initialPatience,
      accountValue: ctx.scenario.accountValue,
      startedAt: s.startedAt,
    },
  });
  return { planOut: plan };
}

async function openerNode(state: StartGraphState, config: LangGraphRunnableConfig) {
  const session = { ...state.session, plan: state.planOut ?? null };
  const ctx = ctxFor(state, config, session);
  const { scenario } = ctx;
  const mood = moodFor(scenario.initialPatience);
  const reply = await withAgent(
    ctx.emit,
    { agent: "client", node: "client", label: `${scenario.client.name} opens the call` },
    async () => {
      const r = await clientReply(ctx, { speaker: "client", mood, patience: scenario.initialPatience });
      return { output: r, summary: r.intent };
    },
    () => ({ output: { text: scenario.fallbackOpener ?? "We need to talk.", citedClauses: [], intent: "fallback opener" }, summary: "Used scripted opener" }),
  );
  ctx.emit({ type: "client_message", data: { speaker: "client", name: scenario.client.name, text: reply.text.trim(), mood } });
  return { openerText: reply.text.trim() };
}

async function coachIntroNode(state: StartGraphState, config: LangGraphRunnableConfig) {
  const scenario = getScenario(state.session.scenarioId)!;
  const session: SessionState = {
    ...state.session,
    plan: state.planOut ?? null,
    mood: moodFor(scenario.initialPatience),
    transcript: state.openerText ? [{ speaker: "client", name: scenario.client.name, text: state.openerText, turn: 0 }] : [],
  };
  const ctx = ctxFor(state, config, session);
  const tip = await coachTip(ctx);
  if (tip) ctx.emit({ type: "coach_tip", data: tip });
  return { tip };
}

export const startGraph = new StateGraph(StartAnnotation)
  .addNode("plan", planNode)
  .addNode("opener", openerNode)
  .addNode("coachIntro", coachIntroNode)
  .addEdge(START, "plan")
  .addConditionalEdges("plan", (s: StartGraphState) => (getScenario(s.session.scenarioId)?.firstSpeaker === "client" ? "opener" : "coachIntro"), ["opener", "coachIntro"])
  .addEdge("opener", "coachIntro")
  .addEdge("coachIntro", END)
  .compile();
