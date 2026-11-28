import { llmConfigured, pingModel } from "@/lib/llm";
import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

let cached: { at: number; value: Awaited<ReturnType<typeof pingModel>> } | null = null;

/** LLM reachability, cached for 60s. Deliberately never touches the database so it can't keep Neon awake. */
export async function GET() {
  if (!cached || Date.now() - cached.at > 60_000) cached = { at: Date.now(), value: await pingModel() };
  return json(
    { llm: cached.value.ok, configured: llmConfigured(), model: cached.value.model, error: cached.value.error },
    { cache: "public, s-maxage=60" },
  );
}
