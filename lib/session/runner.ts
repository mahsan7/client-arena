import { getScenario } from "@/data/scenarios";
import { coachDraft } from "@/lib/agents/coach";
import { traineeMessage, type TraineePersona } from "@/lib/agents/trainee";
import { moodFor } from "@/lib/engine/patience";
import { debriefGraph } from "@/lib/graph/debriefGraph";
import { startGraph } from "@/lib/graph/startGraph";
import { turnGraph } from "@/lib/graph/turnGraph";
import type { Debrief, EndReason, Mode } from "@/lib/types";
import type { DraftEvent, SessionEvent } from "./events";
import { initialState, type SessionState } from "./reducer";

export type Sink = (e: SessionEvent) => void;

/** Numbers events on the server: seq continues from the client's last seen event, t is ms since session start. */
export class Recorder {
  readonly events: SessionEvent[] = [];
  constructor(
    private nextSeq: number,
    private readonly startedAt: number,
    private readonly turn: number,
    private readonly sink?: Sink,
  ) {}
  push = (d: DraftEvent): SessionEvent => {
    const e = { seq: this.nextSeq++, t: Math.max(0, Date.now() - this.startedAt), turn: this.turn, ...d } as SessionEvent;
    this.events.push(e);
    this.sink?.(e);
    return e;
  };
}

export const MAX_MESSAGE_CHARS = 800;

export function newSessionId() {
  return `ses_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function runStart(input: { sessionId: string; scenarioId: string; mode: Mode }, sink?: Sink) {
  const scenario = getScenario(input.scenarioId);
  if (!scenario) throw new Error(`Unknown scenario ${input.scenarioId}`);
  const startedAt = Date.now();
  const rec = new Recorder(0, startedAt, 0, sink);
  const session: SessionState = {
    ...initialState(),
    sessionId: input.sessionId,
    scenarioId: input.scenarioId,
    mode: input.mode,
    startedAt,
    accountValue: scenario.accountValue,
    initialPatience: scenario.initialPatience,
    patience: scenario.initialPatience,
    mood: moodFor(scenario.initialPatience),
  };
  const stream = await startGraph.stream({ session }, { streamMode: ["custom"], recursionLimit: 10 });
  for await (const chunk of stream) {
    const [mode, payload] = chunk as unknown as [string, DraftEvent];
    if (mode === "custom") rec.push(payload);
  }
  return rec.events;
}

export async function runTurn(state: SessionState, message: string, assisted: boolean, sink?: Sink) {
  const rec = new Recorder(state.lastSeq + 1, state.startedAt, state.turn + 1, sink);
  rec.push({ type: "trainee_message", data: { text: message, assisted } });
  let endReason: EndReason | undefined;
  const stream = await turnGraph.stream(
    { session: state, traineeMessage: message, rewrites: 0 },
    { streamMode: ["custom", "updates"], recursionLimit: 25 },
  );
  for await (const chunk of stream) {
    const [mode, payload] = chunk as unknown as [string, unknown];
    if (mode === "custom") rec.push(payload as DraftEvent);
    else if (mode === "updates") {
      const upd = payload as Record<string, { turnResult?: { endReason?: EndReason } }>;
      if (upd.patienceEngine?.turnResult) endReason = upd.patienceEngine.turnResult.endReason;
    }
  }
  rec.push({ type: "turn_completed", data: { turn: state.turn + 1 } });
  if (endReason) rec.push({ type: "session_ended", data: { reason: endReason } });
  return { events: rec.events, endReason };
}

export async function runDebrief(state: SessionState, sink?: Sink): Promise<{ events: SessionEvent[]; debrief?: Debrief }> {
  const rec = new Recorder(state.lastSeq + 1, state.startedAt, state.turn, sink);
  let debrief: Debrief | undefined;
  const stream = await debriefGraph.stream({ session: state }, { streamMode: ["custom"], recursionLimit: 15 });
  for await (const chunk of stream) {
    const [mode, payload] = chunk as unknown as [string, DraftEvent];
    if (mode !== "custom") continue;
    const e = rec.push(payload);
    if (e.type === "debrief_ready") debrief = e.data.report as Debrief;
  }
  return { events: rec.events, debrief };
}

export async function runCoachDraft(state: SessionState, sink?: Sink) {
  const scenario = getScenario(state.scenarioId)!;
  const rec = new Recorder(state.lastSeq + 1, state.startedAt, state.turn, sink);
  const text = await coachDraft({ scenario, state, emit: rec.push });
  if (text) rec.push({ type: "coach_draft", data: { text } });
  return { events: rec.events, text };
}

export async function runTrainee(state: SessionState, persona: TraineePersona, sink?: Sink) {
  const scenario = getScenario(state.scenarioId)!;
  const rec = new Recorder(state.lastSeq + 1, state.startedAt, state.turn + 1, sink);
  const text = await traineeMessage({ scenario, state, emit: rec.push }, persona);
  return { events: rec.events, text: text.slice(0, MAX_MESSAGE_CHARS) };
}
