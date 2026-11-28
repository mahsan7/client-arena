import { isAdmin } from "@/lib/server/admin";
import { json } from "@/lib/server/http";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Permanently deletes a session and all of its events. */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  if (!/^[\w-]+$/.test(id)) return json({ error: "Invalid session id" }, { status: 400 });
  try {
    await getStore().delete(id);
    return json({ deleted: id }, { cache: "no-store" });
  } catch (err) {
    console.error("[admin] delete failed", err);
    return json({ error: "Could not delete the session" }, { status: 500 });
  }
}
