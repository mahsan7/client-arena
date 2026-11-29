import type { SessionEvent } from "@/lib/session/events";
import { readNdjson } from "@/lib/session/stream";
import { getMockMode } from "@/lib/mockMode";
import { MODEL_HEADER } from "@/lib/models";

export type LiveResult = { ok: true; meta: Record<string, unknown> } | { ok: false; error: string; status?: number };

/** Live event source: POSTs to a model route and feeds each streamed event to the reducer as it arrives. */
export async function streamPost(url: string, body: unknown, onEvent: (e: SessionEvent) => void, opts: { model?: string } = {}): Promise<LiveResult> {
  let res: Response;
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (getMockMode()) headers["x-mock-llm"] = "1";
    if (opts.model) headers[MODEL_HEADER] = opts.model;
    res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  } catch {
    return { ok: false, error: "Network error. Check your connection and try again." };
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: data.error ?? `Request failed (${res.status})`, status: res.status };
  }
  const meta: Record<string, unknown> = {};
  let error: string | null = null;
  try {
    await readNdjson(res, (line) => {
      if ("event" in line) onEvent(line.event);
      else if ("meta" in line) Object.assign(meta, line.meta);
      else if ("error" in line) error = line.error;
    });
  } catch {
    error = "The stream was interrupted.";
  }
  return error ? { ok: false, error } : { ok: true, meta };
}
