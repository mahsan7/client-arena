import { badRequest, parseState, rateLimited, record, requireLlm, withMock } from "@/lib/server/http";
import { runDebrief } from "@/lib/session/runner";
import { ndjsonResponse } from "@/lib/session/stream";
import { getStore } from "@/lib/store";

export const maxDuration = 120;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { state?: unknown } | null;
  const state = parseState(body?.state);
  if (typeof state === "string") return badRequest(state);
  if (state.debrief) return badRequest("Debrief already generated");
  if (rateLimited(req, "debrief", 6)) return badRequest("Too many debriefs this minute.", 429);
  const noLlm = requireLlm(req);
  if (noLlm) return noLlm;

  return ndjsonResponse(withMock(req, async (send) => {
    const { events, debrief } = await runDebrief(state, (event) => send({ event }));
    let saved = await record(state.sessionId, events);
    if (saved && debrief) {
      try {
        await getStore().complete(state.sessionId, {
          turns: state.turn,
          outcome: debrief.outcome,
          retainedUsd: debrief.retainedUsd,
          leakedUsd: debrief.leakedUsd,
          overallScore: debrief.overallScore,
        });
      } catch (err) {
        console.error("[store] complete failed", err);
        saved = false;
      }
    }
    send({ meta: { saved } });
  }));
}
