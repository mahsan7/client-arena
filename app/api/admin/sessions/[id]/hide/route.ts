import { json } from "@/lib/server/http";
import { getStore } from "@/lib/store";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const token = process.env.ADMIN_TOKEN;
  const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || auth !== token) return json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  await getStore().hide(id);
  return json({ hidden: id });
}
