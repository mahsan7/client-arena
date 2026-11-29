import { getScenario } from "@/data/scenarios";
import { NO_KEY_MESSAGE } from "@/lib/messages";
import { llmConfigured, runWithMock } from "@/lib/llm";
import { MODEL_HEADER, isModelId } from "@/lib/models";
import type { SessionEvent } from "@/lib/session/events";
import type { SessionState } from "@/lib/session/reducer";
import { getStore } from "@/lib/store";

export function json(data: unknown, init?: ResponseInit & { cache?: string }) {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  if (init?.cache) headers.set("Cache-Control", init.cache);
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function badRequest(message: string, status = 400) {
  return json({ error: message }, { status });
}

const hits = new Map<string, number[]>();

/** Best-effort per-IP limiter (per server instance). */
export function rateLimited(req: Request, key: string, maxPerMinute: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(id) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(id, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > maxPerMinute;
}

export const MOCK_HEADER = "x-mock-llm";
const wantsMock = (req: Request) => req.headers.get(MOCK_HEADER) === "1";

/** Rejects unless a real LLM is configured, mock mode is forced by env, or this request opted into mock. */
export function requireLlm(req: Request) {
  return llmConfigured() || wantsMock(req) ? null : badRequest(NO_KEY_MESSAGE, 503);
}

/** The model name this request will run on, for recording with the session: "mock", the player's pick, or the server default. */
export function requestedModel(req: Request): string | undefined {
  if (process.env.LLM_MOCK === "1" || wantsMock(req)) return "mock";
  const picked = req.headers.get(MODEL_HEADER);
  return isModelId(picked) ? picked : process.env.LITELLM_MODEL;
}

/** Runs a streaming handler with this request's mock opt-in scoped to it (no leaking between requests). */
export function withMock<A extends unknown[], R>(req: Request, fn: (...args: A) => Promise<R>) {
  const picked = req.headers.get(MODEL_HEADER);
  const model = isModelId(picked) ? picked : undefined; // allowlist only; anything else falls back to LITELLM_MODEL
  return (...args: A) => runWithMock(wantsMock(req), () => fn(...args), model);
}

/** Light validation of the session state the browser sends back each turn. */
export function parseState(raw: unknown): SessionState | string {
  const s = raw as SessionState;
  if (!s || typeof s !== "object") return "Missing state";
  if (typeof s.sessionId !== "string" || !/^ses_[\w]+$/.test(s.sessionId)) return "Invalid sessionId";
  if (!getScenario(s.scenarioId)) return "Unknown scenario";
  if (!Array.isArray(s.transcript) || s.transcript.length > 40) return "Invalid transcript";
  if (typeof s.turn !== "number" || s.turn < 0 || s.turn > 6) return "Invalid turn";
  if (typeof s.lastSeq !== "number") return "Invalid lastSeq";
  for (const line of s.transcript) if (typeof line?.text !== "string" || line.text.length > 2000) return "Invalid transcript line";
  return { ...s, ops: [], activeNodes: [] };
}

export async function record(sessionId: string, events: SessionEvent[]): Promise<boolean> {
  try {
    await getStore().appendEvents(sessionId, events);
    return true;
  } catch (err) {
    console.error("[store] append failed", err);
    return false;
  }
}
