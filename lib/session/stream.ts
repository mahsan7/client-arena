import type { SessionEvent } from "./events";

/** One NDJSON line: an event, a meta update (e.g. saved/not saved, trainee text), or an error. */
export type StreamLine = { event: SessionEvent } | { meta: Record<string, unknown> } | { error: string };

export function ndjsonResponse(run: (send: (line: StreamLine) => void) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: StreamLine) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      try {
        await run(send);
      } catch (err) {
        console.error("[stream]", err);
        send({ error: String((err as Error)?.message ?? err).slice(0, 300) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/** Browser side: reads an NDJSON response line by line. */
export async function readNdjson(res: Response, onLine: (line: StreamLine) => void) {
  if (!res.body) throw new Error("No response body");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const raw = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (raw) onLine(JSON.parse(raw) as StreamLine);
    }
  }
  if (buffer.trim()) onLine(JSON.parse(buffer) as StreamLine);
}
