import type { Commitment, Debrief, EndReason, Mode, Mood, Plan, RubricEntry, RubricSkill, TranscriptLine } from "@/lib/types";
import { moodFor } from "@/lib/engine/patience";
import type { SessionEvent } from "./events";

export type OpEntry = Extract<
  SessionEvent,
  {
    type:
      | "agent_started"
      | "agent_finished"
      | "tool_called"
      | "tool_result"
      | "critic_rejected"
      | "director_decision"
      | "twist_fired"
      | "stakeholder_joined"
      | "error"
      | "coach_tip"
      | "session_ended";
  }
>;

const OP_TYPES = new Set<SessionEvent["type"]>([
  "agent_started",
  "agent_finished",
  "tool_called",
  "tool_result",
  "critic_rejected",
  "director_decision",
  "twist_fired",
  "stakeholder_joined",
  "error",
  "coach_tip",
  "session_ended",
]);

export type SessionState = {
  sessionId: string;
  scenarioId: string;
  mode: Mode;
  scenarioVersion: number;
  startedAt: number;
  accountValue: number;
  initialPatience: number;
  plan: Plan | null;
  turn: number;
  transcript: TranscriptLine[];
  patience: number;
  patienceDelta: number;
  patienceHistory: number[];
  mood: Mood;
  goals: Record<string, boolean>;
  triggersHit: string[];
  redLinesCrossed: string[];
  commitments: Commitment[];
  rubric: RubricEntry[];
  activeStakeholder?: { name: string; role: string };
  twistFired: boolean;
  twistText?: string;
  documents: { title: string; text: string }[];
  status: "briefing" | "live" | "ended";
  endReason?: EndReason;
  debrief?: Debrief;
  coachTip?: { technique: string; tip: string; why: string };
  coachDraft?: string;
  activeNodes: string[];
  ops: OpEntry[];
  lastSeq: number;
  lastT: number;
};

export function initialState(): SessionState {
  return {
    sessionId: "",
    scenarioId: "",
    mode: "play",
    scenarioVersion: 1,
    startedAt: 0,
    accountValue: 0,
    initialPatience: 50,
    plan: null,
    turn: 0,
    transcript: [],
    patience: 50,
    patienceDelta: 0,
    patienceHistory: [],
    mood: "guarded",
    goals: {},
    triggersHit: [],
    redLinesCrossed: [],
    commitments: [],
    rubric: [],
    twistFired: false,
    documents: [],
    status: "briefing",
    activeNodes: [],
    ops: [],
    lastSeq: -1,
    lastT: 0,
  };
}

/** Pure: (state, event) → state. Used by live play AND replay. */
export function applyEvent(state: SessionState, e: SessionEvent): SessionState {
  const s: SessionState = { ...state, lastSeq: Math.max(state.lastSeq, e.seq), lastT: Math.max(state.lastT, e.t) };
  if (OP_TYPES.has(e.type)) s.ops = [...state.ops, e as OpEntry];

  switch (e.type) {
    case "session_started": {
      const d = e.data;
      return {
        ...s,
        sessionId: d.sessionId,
        scenarioId: d.scenarioId,
        mode: d.mode,
        scenarioVersion: d.scenarioVersion,
        startedAt: d.startedAt,
        accountValue: d.accountValue,
        initialPatience: d.initialPatience,
        plan: d.plan,
        patience: d.initialPatience,
        patienceHistory: [d.initialPatience],
        mood: moodFor(d.initialPatience),
        status: "live",
      };
    }
    case "trainee_message":
      return {
        ...s,
        turn: e.turn,
        coachDraft: undefined,
        transcript: [...s.transcript, { speaker: "trainee", text: e.data.text, assisted: e.data.assisted, turn: e.turn }],
      };
    case "agent_started":
      return { ...s, activeNodes: [...s.activeNodes.filter((n) => n !== e.data.node), e.data.node] };
    case "agent_finished":
      return { ...s, activeNodes: s.activeNodes.filter((n) => n !== e.data.node) };
    case "twist_fired":
      return {
        ...s,
        twistFired: true,
        twistText: e.data.text,
        documents: e.data.document ? [...s.documents, e.data.document] : s.documents,
        transcript: [...s.transcript, { speaker: "system", text: e.data.text, turn: e.turn }],
      };
    case "stakeholder_joined":
      return { ...s, activeStakeholder: { name: e.data.name, role: e.data.role } };
    case "client_message":
      return {
        ...s,
        transcript: [...s.transcript, { speaker: e.data.speaker, name: e.data.name, text: e.data.text, mood: e.data.mood, turn: e.turn }],
      };
    case "state_snapshot": {
      const d = e.data;
      return {
        ...s,
        patience: d.patience,
        patienceDelta: d.patienceDelta,
        mood: d.mood,
        goals: d.goals,
        triggersHit: d.triggersHit,
        redLinesCrossed: d.redLinesCrossed,
        commitments: d.commitments,
        rubric: d.rubric as RubricEntry[],
        patienceHistory: d.patienceHistory,
      };
    }
    case "coach_tip":
      return { ...s, coachTip: e.data };
    case "coach_draft":
      return { ...s, coachDraft: e.data.text };
    case "turn_completed":
      return { ...s, activeNodes: [] };
    case "session_ended":
      return { ...s, status: "ended", endReason: e.data.reason, activeNodes: [] };
    case "debrief_ready":
      return { ...s, debrief: { ...e.data.report, skillAverages: e.data.report.skillAverages as Record<RubricSkill, number> } };
    default:
      return s;
  }
}

export function reduceEvents(events: SessionEvent[], from: SessionState = initialState()): SessionState {
  return events.reduce(applyEvent, from);
}

/** What the browser sends to the server each turn. The graph only needs the story so far, not the ops log. */
export function toWireState(s: SessionState): SessionState {
  return { ...s, ops: [], activeNodes: [] };
}
