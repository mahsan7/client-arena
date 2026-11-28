import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const post = (headers: Record<string, string> = {}) => new Request("http://x/api", { method: "POST", headers });

describe("requireLlm / mock toggle", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("LLM_MOCK", "");
    vi.stubEnv("LITELLM_API_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("rejects with a 503 when no key is set and mock is not requested", async () => {
    const { requireLlm } = await import("@/lib/server/http");
    const res = requireLlm(post());
    expect(res?.status).toBe(503);
    expect((await res!.json()).error).toMatch(/API key is not set/);
  });

  it("allows the request when the mock header is sent", async () => {
    const { requireLlm, withMock } = await import("@/lib/server/http");
    const { isMock } = await import("@/lib/llm");
    const req = post({ "x-mock-llm": "1" });
    expect(requireLlm(req)).toBeNull();
    expect(await withMock(req, async () => isMock())()).toBe(true);
    expect(isMock()).toBe(false); // does not leak outside the request
  });
});
