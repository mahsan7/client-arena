import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const post = (headers: Record<string, string> = {}) => new Request("http://x/api", { method: "POST", headers });

describe("requireLlm / model pick", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("LITELLM_API_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("rejects with a 503 when no API key is set", async () => {
    const { requireLlm } = await import("@/lib/server/http");
    const res = requireLlm();
    expect(res?.status).toBe(503);
    expect((await res!.json()).error).toMatch(/API key is not set/);
  });

  it("allows requests once the server is configured", async () => {
    vi.stubEnv("LITELLM_API_KEY", "sk-test");
    vi.stubEnv("LITELLM_MODEL", "claude-haiku");
    vi.stubEnv("LITELLM_BASE_URL", "http://llm.test/v1");
    const { requireLlm } = await import("@/lib/server/http");
    expect(requireLlm()).toBeNull();
  });

  it("scopes the player's model pick to the request and ignores models outside the allowlist", async () => {
    vi.stubEnv("LITELLM_MODEL", "claude-haiku");
    const { withModel } = await import("@/lib/server/http");
    const { activeModel } = await import("@/lib/llm");
    const picked = post({ "x-llm-model": "claude-sonnet-5-5" });
    expect(await withModel(picked, async () => activeModel())()).toBe("claude-sonnet-5-5");
    expect(activeModel()).toBe("claude-haiku"); // does not leak outside the request
    expect(await withModel(post({ "x-llm-model": "gpt-evil" }), async () => activeModel())()).toBe("claude-haiku");
  });
});
