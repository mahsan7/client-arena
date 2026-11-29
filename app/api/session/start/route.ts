import { getScenario } from "@/data/scenarios";
import { badRequest, rateLimited, record, requestedModel, requireLlm, withMock } from "@/lib/server/http";
import { newSessionId, runStart } from "@/lib/session/runner";
import { ndjsonResponse } from "@/lib/session/stream";
import { getStore } from "@/lib/store";
import type { Mode } from "@/lib/types";

export const maxDuration = 120;

const MODES: Mode[] = ["play", "watch-rookie", "watch-pro"];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { scenarioId?: string; mode?: Mode; visitorId?: string } | null;
  if (!body?.scenarioId || !getScenario(body.scenarioId)) return badRequest("Unknown scenario");
  const mode = MODES.includes(body.mode as Mode) ? (body.mode as Mode) : "play";
  if (rateLimited(req, "start", 10)) return badRequest("Too many sessions started. Wait a minute.", 429);
  const noLlm = requireLlm(req);
  if (noLlm) return noLlm;

  const sessionId = newSessionId();
  const model = requestedModel(req);
  const visitorId = typeof body.visitorId === "string" ? body.visitorId.slice(0, 64) : undefined;
  let created = true;
  try {
    await getStore().create({ id: sessionId, scenarioId: body.scenarioId, mode, visitorId, model });
  } catch (err) {
    console.error("[store] create failed", err);
    created = false;
  }

  return ndjsonResponse(withMock(req, async (send) => {
    const events = await runStart({ sessionId, scenarioId: body.scenarioId!, mode }, (event) => send({ event }));
    const saved = created && (await record(sessionId, events));
    send({ meta: { saved, model } });
  }));
}
