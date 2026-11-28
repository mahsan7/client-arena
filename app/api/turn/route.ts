import { badRequest, parseState, rateLimited, record, requireLlm, withMock } from "@/lib/server/http";
import { MAX_MESSAGE_CHARS, runTurn } from "@/lib/session/runner";
import { ndjsonResponse } from "@/lib/session/stream";

export const maxDuration = 120;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { state?: unknown; message?: string; assisted?: boolean } | null;
  const state = parseState(body?.state);
  if (typeof state === "string") return badRequest(state);
  const message = String(body?.message ?? "").trim();
  if (!message) return badRequest("Empty message");
  if (message.length > MAX_MESSAGE_CHARS) return badRequest(`Keep messages under ${MAX_MESSAGE_CHARS} characters`);
  if (state.status === "ended" || state.turn >= 6) return badRequest("Session already ended");
  if (rateLimited(req, "turn", 20)) return badRequest("Slow down: too many turns this minute.", 429);
  const noLlm = requireLlm(req);
  if (noLlm) return noLlm;

  return ndjsonResponse(withMock(req, async (send) => {
    const { events } = await runTurn(state, message, Boolean(body?.assisted), (event) => send({ event }));
    send({ meta: { saved: await record(state.sessionId, events) } });
  }));
}
