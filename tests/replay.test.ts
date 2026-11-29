import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURED } from "@/data/featured";
import { SessionFileSchema, type SessionFile } from "@/lib/session/events";
import { reduceEvents } from "@/lib/session/reducer";
import { buildStates, fetchSession, replayDelay, MAX_GAP_MS } from "@/lib/sources/replay";

const MODEL_ROUTES = ["/api/turn", "/api/coach", "/api/debrief", "/api/trainee", "/api/session/start"];

/** Stored sessions in the saved-session format (static data; no model is involved). */
const fixture = (name: string): SessionFile =>
  SessionFileSchema.parse(JSON.parse(readFileSync(fileURLToPath(new URL(`../data/featured/archive/${name}.json`, import.meta.url)), "utf8")));

afterEach(() => vi.unstubAllGlobals());

describe("replay", () => {
  it("replaying a saved session ends in the same state as reducing its events", () => {
    const file = fixture("black-friday-pro");
    const end = reduceEvents(file.events);
    expect(end.status).toBe("ended");
    expect(end.debrief).toBeDefined();
    const states = buildStates(file.events);
    expect(JSON.stringify(states[states.length - 1])).toBe(JSON.stringify(end));
  });

  it("makes exactly one read-only request and never calls a model route", async () => {
    const file = fixture("free-feature-rookie");
    const id = "ses_replaytest";
    const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(file), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const loaded = await fetchSession(id);
    const states = buildStates(loaded.events);
    for (let i = -1; i < loaded.events.length - 1; i++) expect(replayDelay(loaded.events, i, 1)).toBeLessThanOrEqual(MAX_GAP_MS);

    expect(states[states.length - 1].debrief?.outcome).toBe(reduceEvents(file.events).debrief?.outcome);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`/api/sessions/${id}`);
    for (const [url] of fetchMock.mock.calls) for (const route of MODEL_ROUTES) expect(String(url)).not.toContain(route);
  });

  it("featured sessions replay to the end with no requests at all", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const f of [...FEATURED, fixture("missed-deadline-pro")]) {
      const parsed = SessionFileSchema.parse(f);
      const end = reduceEvents(parsed.events);
      expect(end.status).toBe("ended");
      expect(end.debrief).toBeDefined();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("every stored event validates against the schema and is numbered in order", () => {
    const file = fixture("missed-deadline-pro");
    for (const e of file.events) expect(() => SessionFileSchema.shape.events.element.parse(e)).not.toThrow();
    expect(file.events[0].type).not.toBe("trainee_message");
    expect(file.events.map((e) => e.seq)).toEqual(file.events.map((_, i) => i));
  });
});
