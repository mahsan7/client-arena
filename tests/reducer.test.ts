import { describe, expect, it } from "vitest";
import { SessionEventSchema, type SessionEvent } from "@/lib/session/events";
import { applyEvent, initialState, reduceEvents } from "@/lib/session/reducer";

let seq = 0;
const ev = (e: Omit<SessionEvent, "seq" | "t">): SessionEvent => SessionEventSchema.parse({ ...e, seq: seq++, t: seq * 100 });

const started = ev({
  type: "session_started",
  turn: 0,
  data: {
    sessionId: "ses_test",
    scenarioId: "free-feature",
    mode: "play",
    scenarioVersion: 1,
    plan: { variation: "v", twistTurn: 3, focus: "f" },
    initialPatience: 55,
    accountValue: 180000,
    startedAt: 1,
  },
});

describe("reducer", () => {
  it("initialises from session_started", () => {
    const s = applyEvent(initialState(), started);
    expect(s.status).toBe("live");
    expect(s.patience).toBe(55);
    expect(s.patienceHistory).toEqual([55]);
    expect(s.mood).toBe("guarded");
  });

  it("builds the transcript, ops and backstage state from events only", () => {
    const events = [
      started,
      ev({ type: "client_message", turn: 0, data: { speaker: "client", name: "Priya", text: "Hi", mood: "guarded" } }),
      ev({ type: "trainee_message", turn: 1, data: { text: "Hello", assisted: true } }),
      ev({ type: "agent_started", turn: 1, data: { agent: "observer", node: "observer", label: "x" } }),
      ev({ type: "tool_called", turn: 1, data: { agent: "observer", tool: "score_rubric", args: {}, callId: "a" } }),
      ev({ type: "agent_finished", turn: 1, data: { agent: "observer", node: "observer", status: "ok", summary: "ok", durationMs: 5 } }),
      ev({ type: "twist_fired", turn: 1, data: { text: "CFO joins", document: { title: "Doc", text: "t" } } }),
      ev({ type: "stakeholder_joined", turn: 1, data: { name: "Daniel", role: "CFO" } }),
      ev({
        type: "state_snapshot",
        turn: 1,
        data: {
          patience: 70,
          patienceDelta: 15,
          mood: "cooperative",
          goals: { sso_plan: true },
          triggersHit: ["options"],
          redLinesCrossed: [],
          commitments: [{ text: "x", kind: "free_work", costUsd: 100, note: "" }],
          rubric: [{ turn: 1, scores: { empathy: 3 }, evidence: "e" }],
          patienceHistory: [55, 70],
        },
      }),
      ev({ type: "turn_completed", turn: 1, data: { turn: 1 } }),
      ev({ type: "session_ended", turn: 1, data: { reason: "resolved" } }),
    ];
    const s = reduceEvents(events);
    expect(s.transcript.map((l) => l.speaker)).toEqual(["client", "trainee", "system"]);
    expect(s.transcript[1].assisted).toBe(true);
    expect(s.turn).toBe(1);
    expect(s.patience).toBe(70);
    expect(s.goals.sso_plan).toBe(true);
    expect(s.activeStakeholder?.name).toBe("Daniel");
    expect(s.documents).toHaveLength(1);
    expect(s.activeNodes).toEqual([]);
    expect(s.status).toBe("ended");
    expect(s.endReason).toBe("resolved");
    expect(s.ops.some((o) => o.type === "tool_called")).toBe(true);
    expect(s.lastSeq).toBe(events[events.length - 1].seq);
  });

  it("is pure: applying the same events twice gives identical results", () => {
    const events = [started, ev({ type: "trainee_message", turn: 1, data: { text: "a", assisted: false } })];
    expect(JSON.stringify(reduceEvents(events))).toBe(JSON.stringify(reduceEvents(events)));
    const before = applyEvent(initialState(), started);
    const snapshot = JSON.stringify(before);
    applyEvent(before, events[1]);
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});
