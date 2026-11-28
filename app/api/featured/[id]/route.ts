import { getFeatured } from "@/data/featured";
import { json } from "@/lib/server/http";

/** Bundled featured session as a downloadable file. Static data: no LLM, no database. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const f = getFeatured(id);
  return f ? json(f, { cache: "public, max-age=86400, immutable" }) : json({ error: "Not found" }, { status: 404 });
}
