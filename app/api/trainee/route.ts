import { badRequest, parseState, rateLimited, record, requireLlm, withMock } from "@/lib/server/http";
import { runTrainee } from "@/lib/session/runner";
import { ndjsonResponse } from "@/lib/session/stream";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { state?: unknown; persona?: string } | null;
  const state = parseState(body?.state);
  if (typeof state === "string") return badRequest(state);
  if (state.status === "ended") return badRequest("Session already ended");
  if (rateLimited(req, "trainee", 20)) return badRequest("Too many requests this minute.", 429);
  const noLlm = requireLlm(req);
  if (noLlm) return noLlm;
  const persona = body?.persona === "pro" ? "pro" : "rookie";

  return ndjsonResponse(withMock(req, async (send) => {
    const { events, text } = await runTrainee(state, persona, (event) => send({ event }));
    const saved = await record(state.sessionId, events);
    send({ meta: { traineeText: text, saved } });
  }));
}
