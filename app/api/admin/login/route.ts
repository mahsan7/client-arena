import { adminEnabled, clearedCookie, isAdmin, sessionCookie, tokenMatches } from "@/lib/server/admin";
import { badRequest, json, rateLimited } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Is the current browser signed in as admin? */
export async function GET(req: Request) {
  return json({ admin: isAdmin(req), enabled: adminEnabled() }, { cache: "no-store" });
}

export async function POST(req: Request) {
  if (rateLimited(req, "admin-login", 8)) return badRequest("Too many attempts. Wait a minute.", 429);
  if (!adminEnabled()) return badRequest("Admin access is not configured on this deployment (ADMIN_TOKEN is not set).", 503);
  const body = (await req.json().catch(() => null)) as { token?: string } | null;
  if (!tokenMatches(body?.token)) return badRequest("Invalid admin token.", 401);
  return json({ admin: true }, { headers: { "Set-Cookie": sessionCookie() }, cache: "no-store" });
}

/** Sign out. */
export async function DELETE() {
  return json({ admin: false }, { headers: { "Set-Cookie": clearedCookie() }, cache: "no-store" });
}
