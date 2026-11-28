import { json } from "@/lib/server/http";
import { SCHEMA_VERSION } from "@/lib/session/events";
import { getStore } from "@/lib/store";

/** One full session for replay. Reads stored data only; never calls a model. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const found = await getStore().get(id);
    if (!found) return json({ error: "Session not found" }, { status: 404 });
    const done = found.meta.status === "completed";
    return json(
      { schemaVersion: SCHEMA_VERSION, session: found.meta, events: found.events },
      { cache: done ? "public, max-age=3600, s-maxage=86400, immutable" : "no-store" },
    );
  } catch (err) {
    console.error("[sessions] get failed", err);
    return json({ error: "Could not load session" }, { status: 503 });
  }
}
