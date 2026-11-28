import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "ca_admin";
const MAX_AGE_S = 60 * 60 * 8;

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Session cookie value derived from the token, so the raw token is never stored in the browser. */
const cookieValue = (token: string) => createHmac("sha256", token).update("clientarena-admin-session").digest("hex");

export const adminEnabled = () => Boolean(process.env.ADMIN_TOKEN);

export function tokenMatches(candidate: unknown): boolean {
  const token = process.env.ADMIN_TOKEN;
  return Boolean(token) && typeof candidate === "string" && safeEqual(candidate, token!);
}

function cookieFrom(req: Request, name: string): string | undefined {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}

/** Authenticated via the admin cookie (browser) or an `Authorization: Bearer <ADMIN_TOKEN>` header (scripts). */
export function isAdmin(req: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return false;
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (bearer && safeEqual(bearer, token)) return true;
  const cookie = cookieFrom(req, ADMIN_COOKIE);
  return Boolean(cookie) && safeEqual(cookie!, cookieValue(token));
}

export function sessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${cookieValue(process.env.ADMIN_TOKEN!)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE_S}${secure}`;
}

export const clearedCookie = () => `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
