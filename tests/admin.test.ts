import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const req = (headers: Record<string, string> = {}) => new Request("http://x/api", { headers });

describe("admin auth", () => {
  beforeEach(() => vi.stubEnv("ADMIN_TOKEN", "s3cret"));
  afterEach(() => vi.unstubAllEnvs());

  it("accepts the right token and rejects others", async () => {
    const { tokenMatches } = await import("@/lib/server/admin");
    expect(tokenMatches("s3cret")).toBe(true);
    expect(tokenMatches("nope")).toBe(false);
    expect(tokenMatches(undefined)).toBe(false);
  });

  it("authenticates by cookie issued at login or by bearer token", async () => {
    const { isAdmin, sessionCookie } = await import("@/lib/server/admin");
    const cookie = sessionCookie().split(";")[0];
    expect(isAdmin(req({ cookie }))).toBe(true);
    expect(isAdmin(req({ cookie: "ca_admin=forged" }))).toBe(false);
    expect(isAdmin(req({ authorization: "Bearer s3cret" }))).toBe(true);
    expect(isAdmin(req())).toBe(false);
    expect(cookie).not.toContain("s3cret");
  });

  it("is disabled when ADMIN_TOKEN is unset", async () => {
    vi.stubEnv("ADMIN_TOKEN", "");
    const { isAdmin, tokenMatches } = await import("@/lib/server/admin");
    expect(isAdmin(req({ authorization: "Bearer " }))).toBe(false);
    expect(tokenMatches("")).toBe(false);
  });
});

describe("FileStore.delete", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "ca-store-"));
    vi.spyOn(process, "cwd").mockReturnValue(dir);
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  it("permanently removes the session", async () => {
    const { FileStore } = await import("@/lib/store/file");
    const store = new FileStore();
    await store.create({ id: "ses_abc", scenarioId: "black-friday", mode: "play" });
    expect((await store.list({ limit: 10 })).items).toHaveLength(1);
    await store.delete("ses_abc");
    expect((await store.list({ limit: 10 })).items).toHaveLength(0);
    expect(await store.get("ses_abc")).toBeNull();
    await expect(store.delete("ses_abc")).resolves.toBeUndefined();
  });
});
