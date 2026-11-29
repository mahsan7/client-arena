import { z } from "zod";

export const SCHEMA_VERSION = 1;

export const AGENTS = ["director", "client", "stakeholder", "observer", "referee", "coach", "debrief", "trainee", "engine"] as const;
export type AgentName = (typeof AGENTS)[number];

const agent = z.enum(AGENTS);
const mood = z.enum(["cooperative", "guarded", "angry", "ready to walk"]);
const scores = z.record(z.string(), z.number());

const commitment = z.object({
  text: z.string(),
  kind: z.enum(["free_work", "discount", "credit", "date", "billable", "other"]),
  costUsd: z.number(),
  note: z.string(),
  firm: z.boolean().optional(),
  terms: z
    .object({ hours: z.number().optional(), weeks: z.number().optional(), percent: z.number().optional(), amountUsd: z.number().optional() })
    .optional(),
});

const rubricEntry = z.object({ turn: z.number(), scores, evidence: z.string() });

const debrief = z.object({
  outcome: z.enum(["saved", "at_risk", "lost"]),
  retainedUsd: z.number(),
  leakedUsd: z.number(),
  overallScore: z.number(),
  skillAverages: scores,
  headline: z.string(),
  summary: z.string(),
  keyMoments: z.array(z.object({ turn: z.number(), title: z.string(), detail: z.string(), impact: z.enum(["positive", "negative"]) })),
  best: z.object({ turn: z.number(), text: z.string(), why: z.string(), proRewrite: z.string() }).optional(),
  worst: z.object({ turn: z.number(), text: z.string(), why: z.string(), proRewrite: z.string() }).optional(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  nextScenario: z.object({ id: z.string(), reason: z.string() }),
  managerNote: z.string(),
  hiddenAgenda: z.object({ summary: z.string(), goals: z.array(z.object({ label: z.string(), met: z.boolean() })), variation: z.string() }),
});

const ev = <T extends string, D extends z.ZodTypeAny>(type: T, data: D) =>
  z.object({ seq: z.number(), t: z.number(), turn: z.number(), type: z.literal(type), data });

export const SessionEventSchema = z.discriminatedUnion("type", [
  ev(
    "session_started",
    z.object({
      sessionId: z.string(),
      scenarioId: z.string(),
      mode: z.enum(["play", "watch-rookie", "watch-pro"]),
      scenarioVersion: z.number(),
      plan: z.object({ variation: z.string(), twistTurn: z.number(), focus: z.string() }),
      initialPatience: z.number(),
      accountValue: z.number(),
      startedAt: z.number(),
    }),
  ),
  ev("trainee_message", z.object({ text: z.string(), assisted: z.boolean() })),
  ev("agent_started", z.object({ agent, node: z.string(), label: z.string() })),
  ev(
    "agent_finished",
    z.object({ agent, node: z.string(), status: z.enum(["ok", "skipped", "error"]), summary: z.string(), output: z.unknown().optional(), durationMs: z.number() }),
  ),
  ev("tool_called", z.object({ agent, tool: z.string(), args: z.unknown(), callId: z.string() })),
  ev("tool_result", z.object({ agent, tool: z.string(), result: z.unknown(), callId: z.string() })),
  ev("critic_rejected", z.object({ reason: z.string(), target: z.enum(["client", "stakeholder"]), draft: z.string() })),
  ev("director_decision", z.object({ action: z.enum(["continue", "twist", "spawn", "end"]), reason: z.string(), nextSpeaker: z.enum(["client", "stakeholder"]).optional() })),
  ev("twist_fired", z.object({ text: z.string(), document: z.object({ title: z.string(), text: z.string() }).optional() })),
  ev("stakeholder_joined", z.object({ name: z.string(), role: z.string() })),
  ev("client_message", z.object({ speaker: z.enum(["client", "stakeholder"]), name: z.string(), text: z.string(), mood })),
  ev(
    "state_snapshot",
    z.object({
      patience: z.number(),
      patienceDelta: z.number(),
      mood,
      goals: z.record(z.string(), z.boolean()),
      triggersHit: z.array(z.string()),
      redLinesCrossed: z.array(z.string()),
      commitments: z.array(commitment),
      rubric: z.array(rubricEntry),
      patienceHistory: z.array(z.number()),
    }),
  ),
  ev("coach_tip", z.object({ technique: z.string(), tip: z.string(), why: z.string() })),
  ev("coach_draft", z.object({ text: z.string() })),
  ev("turn_completed", z.object({ turn: z.number() })),
  ev("session_ended", z.object({ reason: z.enum(["resolved", "patience_zero", "red_line", "turn_cap"]) })),
  ev("debrief_ready", z.object({ report: debrief })),
  ev("error", z.object({ agent: z.string(), message: z.string(), recovered: z.boolean() })),
]);

export type SessionEvent = z.infer<typeof SessionEventSchema>;
export type EventType = SessionEvent["type"];
export type EventOf<T extends EventType> = Extract<SessionEvent, { type: T }>;
export type EventData<T extends EventType> = EventOf<T>["data"];

/** An event before the server numbers it. */
export type DraftEvent = { [K in EventType]: { type: K; data: EventData<K> } }[EventType];

export const SessionFileSchema = z.object({
  schemaVersion: z.number(),
  session: z.object({
    id: z.string(),
    scenarioId: z.string(),
    mode: z.string(),
    createdAt: z.string().optional(),
    model: z.string().optional(),
  }).passthrough(),
  events: z.array(SessionEventSchema),
});
export type SessionFile = z.infer<typeof SessionFileSchema>;

/** Upgrades events from older schema versions so old sessions still replay. */
export function upgradeEvents(events: unknown[], _fromVersion: number): SessionEvent[] {
  return events.map((e) => SessionEventSchema.parse(e));
}
