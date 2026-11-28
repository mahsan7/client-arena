import { isAdmin } from "@/lib/server/admin";
import { json } from "@/lib/server/http";
import { getStore } from "@/lib/store";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  await getStore().hide(id);
  return json({ hidden: id });
}
