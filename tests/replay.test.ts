import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURED } from "@/data/featured";
import { SCHEMA_VERSION, SessionFileSchema } from "@/lib/session/events";
import { reduceEvents } from "@/lib/session/reducer";
import { simulateSession } from "@/lib/session/simulate";
import { buildStates, fetchSession, replayDelay, MAX_GAP_MS } from "@/lib/sources/replay";

const MODEL_ROUTES = ["/api/turn", "/api/coach", "/api/debrief", "/api/trainee", "/api/session/start"];

afterEach(() => vi.unstubAllGlobals());

describe("replay", () => {
  it("replaying a saved session ends in the same state as the live session", async () => {
    const live = await simulateSession("black-friday", "pro");
    expect(live.state.status).toBe("ended");
    expect(live.state.debrief).toBeDefined();
    const states = buildStates(live.events);
    expect(JSON.stringify(states[states.length - 1])).toBe(JSON.stringify(live.state));
  });

  it("makes exactly one read-only request and never calls a model route", async () => {
    const live = await simulateSession("free-feature", "rookie");
    const file = { schemaVersion: SCHEMA_VERSION, session: { id: live.sessionId, scenarioId: "free-feature", mode: "watch-rookie" }, events: live.events };
    const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify(file), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const loaded = await fetchSession(live.sessionId);
    const states = buildStates(loaded.events);
    for (let i = -1; i < loaded.events.length - 1; i++) expect(replayDelay(loaded.events, i, 1)).toBeLessThanOrEqual(MAX_GAP_MS);

    expect(states[states.length - 1].debrief?.outcome).toBe(live.state.debrief?.outcome);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`/api/sessions/${live.sessionId}`);
    for (const [url] of fetchMock.mock.calls) for (const route of MODEL_ROUTES) expect(String(url)).not.toContain(route);
  });

  it("featured sessions replay to the end with no requests at all", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const f of FEATURED) {
      const parsed = SessionFileSchema.parse(f);
      const end = reduceEvents(parsed.events);
      expect(end.status).toBe("ended");
      expect(end.debrief).toBeDefined();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("every stored event validates against the schema", async () => {
    const live = await simulateSession("missed-deadline", "pro");
    for (const e of live.events) expect(() => SessionFileSchema.shape.events.element.parse(e)).not.toThrow();
    expect(live.events[0].type).not.toBe("trainee_message");
    expect(live.events.map((e) => e.seq)).toEqual(live.events.map((_, i) => i));
  });
});
