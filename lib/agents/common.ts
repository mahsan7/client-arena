import type { Emit } from "@/lib/llm";
import type { AgentName } from "@/lib/session/events";
import type { SessionState } from "@/lib/session/reducer";
import type { Mood, Scenario } from "@/lib/types";

export type AgentCtx = { scenario: Scenario; state: SessionState; emit: Emit };

/** Emits agent_started / agent_finished around an agent call. On failure, uses the fallback (status "skipped") if given. */
export async function withAgent<T>(
  emit: Emit,
  meta: { agent: AgentName; node: string; label: string },
  fn: () => Promise<{ output: T; summary: string }>,
  fallback?: (err: unknown) => { output: T; summary: string },
): Promise<T> {
  const started = Date.now();
  emit({ type: "agent_started", data: meta });
  try {
    const { output, summary } = await fn();
    emit({ type: "agent_finished", data: { ...meta, status: "ok", summary, output, durationMs: Date.now() - started } });
    return output;
  } catch (err) {
    const message = String((err as Error)?.message ?? err).slice(0, 300);
    console.error(`[agent:${meta.agent}]`, err);
    if (!fallback) {
      emit({ type: "error", data: { agent: meta.agent, message, recovered: false } });
      emit({ type: "agent_finished", data: { ...meta, status: "error", summary: message, durationMs: Date.now() - started } });
      throw err;
    }
    const fb = fallback(err);
    emit({ type: "error", data: { agent: meta.agent, message, recovered: true } });
    emit({ type: "agent_finished", data: { ...meta, status: "skipped", summary: fb.summary, output: fb.output, durationMs: Date.now() - started } });
    return fb.output;
  }
}

export function speakerLabel(scenario: Scenario, line: { speaker: string; name?: string }) {
  if (line.speaker === "trainee") return "Account manager (Kestrel Digital)";
  if (line.speaker === "system") return "[Event]";
  if (line.speaker === "stakeholder") return `${line.name ?? scenario.twist.stakeholder?.name} (${scenario.twist.stakeholder?.role ?? "stakeholder"})`;
  return `${scenario.client.name} (${scenario.client.role})`;
}

export function formatTranscript(scenario: Scenario, state: SessionState, maxLines = 10) {
  const lines = state.transcript;
  if (!lines.length) return "(No messages yet.)";
  const omitted = Math.max(0, lines.length - maxLines);
  const recent = lines.slice(-maxLines);
  const head = omitted ? `(${omitted} earlier messages omitted.)\n` : "";
  return head + recent.map((l) => `[turn ${l.turn}] ${speakerLabel(scenario, l)}: ${l.text}`).join("\n");
}

export function caseFileText(scenario: Scenario, state?: SessionState) {
  const cf = scenario.caseFile;
  const docs = state?.documents ?? [];
  return [
    "CONTRACT CLAUSES:",
    ...cf.clauses.map((c) => `- ${c.id} ${c.title}: ${c.text}`),
    "PROJECT LOG:",
    ...cf.projectLog.map((e) => `- ${e.id} (${e.date}): ${e.entry}`),
    "TEAM CAPACITY:",
    ...cf.capacity.map((c) => `- ${c.team}: ${c.hoursPerWeek}h/week spare. ${c.note}`),
    `RATE CARD: ${cf.rateCard.map((r) => `${r.role} $${r.rateUsd}/h`).join(", ")}; blended $${cf.blendedRateUsd}/h.`,
    ...(docs.length ? ["SHARED DOCUMENTS:", ...docs.map((d) => `- ${d.title}: ${d.text}`)] : []),
  ].join("\n");
}

export function traineeBriefing(scenario: Scenario) {
  const b = scenario.briefing;
  return `Scenario: ${scenario.title} (${scenario.category}). Client: ${scenario.client.name}, ${scenario.client.role}.
Trainee role: ${b.yourRole}
Situation: ${b.situation}
Goal: ${b.yourGoal}
At stake: ${b.atStake}`;
}

export const MOOD_GUIDANCE: Record<Mood, string> = {
  cooperative: "You're warming up. Acknowledge good points, move toward agreement, and be specific about what you need to close.",
  guarded: "You're skeptical. Probe, ask for specifics, and don't concede easily.",
  angry: "You're frustrated. Short sentences. Challenge them and mention consequences (escalating, reviewing the contract), but stay professional.",
  "ready to walk": "You're about to end the relationship. Cold and curt. Give them one last chance at most.",
};

export function lastTraineeMessage(state: SessionState) {
  return [...state.transcript].reverse().find((l) => l.speaker === "trainee")?.text ?? "";
}

export function lastCounterpartMessage(state: SessionState) {
  return [...state.transcript].reverse().find((l) => l.speaker === "client" || l.speaker === "stakeholder");
}
