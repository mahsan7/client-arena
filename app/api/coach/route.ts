import { getScenario } from "@/data/scenarios";
import { coachTip } from "@/lib/agents/coach";
import { badRequest, parseState, rateLimited, record, requireLlm, withMock } from "@/lib/server/http";
import { Recorder, runCoachDraft } from "@/lib/session/runner";
import { ndjsonResponse } from "@/lib/session/stream";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { state?: unknown; kind?: "tip" | "draft" } | null;
  const state = parseState(body?.state);
  if (typeof state === "string") return badRequest(state);
  if (rateLimited(req, "coach", 20)) return badRequest("Too many coach requests this minute.", 429);
  const noLlm = requireLlm(req);
  if (noLlm) return noLlm;

  return ndjsonResponse(withMock(req, async (send) => {
    let events;
    if (body?.kind === "tip") {
      const rec = new Recorder(state.lastSeq + 1, state.startedAt, state.turn, (event) => send({ event }));
      const tip = await coachTip({ scenario: getScenario(state.scenarioId)!, state, emit: rec.push });
      if (tip) rec.push({ type: "coach_tip", data: tip });
      events = rec.events;
    } else {
      events = (await runCoachDraft(state, (event) => send({ event }))).events;
    }
    send({ meta: { saved: await record(state.sessionId, events) } });
  }));
}
