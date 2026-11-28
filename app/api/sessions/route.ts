import { json } from "@/lib/server/http";
import { getStore } from "@/lib/store";

/** History list. No LLM. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (k: string) => url.searchParams.get(k) || undefined;
  try {
    const result = await getStore().list({
      scenarioId: q("scenarioId"),
      mode: q("mode"),
      outcome: q("outcome"),
      visitorId: q("mine"),
      cursor: q("cursor"),
      limit: Math.min(50, Number(q("limit") ?? 20) || 20),
    });
    return json(result, { cache: "public, s-maxage=30, stale-while-revalidate=300" });
  } catch (err) {
    console.error("[sessions] list failed", err);
    return json({ error: "Could not load history" }, { status: 503 });
  }
}
