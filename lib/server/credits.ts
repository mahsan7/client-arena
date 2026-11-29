// Server-only: reads LITELLM_API_KEY. Only import this from server components / route handlers, never from a "use client" file.

export type Credits = {
  spendUsd: number;
  budgetUsd: number | null;
  remainingUsd: number | null;
  usedPct: number | null;
  budgetDuration: string | null;
  budgetResetAt: string | null;
  expiresAt: string | null;
  rpmLimit: number | null;
  models: string[];
};

export type CreditsResult = { ok: true; credits: Credits } | { ok: false; error: string };

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

/** LiteLLM exposes /key/info at the proxy root, while LITELLM_BASE_URL points at its OpenAI-compatible /v1. */
function keyInfoUrl(baseUrl: string) {
  return `${baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "")}/key/info`;
}

/**
 * Calls LiteLLM `GET /key/info` for the server's own key. The key is sent only server-to-server, and the result is
 * copied through an allowlist so nothing sensitive (the key/token, owner e-mail, team ids, metadata) can reach the page.
 */
export async function getCredits(): Promise<CreditsResult> {
  const key = process.env.LITELLM_API_KEY;
  const base = process.env.LITELLM_BASE_URL;
  if (!key || !base) return { ok: false, error: "LiteLLM is not configured on this server." };
  try {
    const res = await fetch(keyInfoUrl(base), { headers: { Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return { ok: false, error: `LiteLLM returned ${res.status} for key info.` };
    const info = ((await res.json()) as { info?: Record<string, unknown> }).info;
    if (!info) return { ok: false, error: "LiteLLM returned no key info." };

    const spendUsd = num(info.spend) ?? 0;
    const budgetUsd = num(info.max_budget);
    return {
      ok: true,
      credits: {
        spendUsd,
        budgetUsd,
        remainingUsd: budgetUsd == null ? null : Math.max(0, budgetUsd - spendUsd),
        usedPct: budgetUsd ? Math.min(100, (spendUsd / budgetUsd) * 100) : null,
        budgetDuration: str(info.budget_duration),
        budgetResetAt: str(info.budget_reset_at),
        expiresAt: str(info.expires),
        rpmLimit: num(info.rpm_limit),
        models: Array.isArray(info.models) ? info.models.filter((m): m is string => typeof m === "string") : [],
      },
    };
  } catch {
    // Deliberately generic: error text from fetch could include the URL.
    return { ok: false, error: "Couldn't reach LiteLLM to read key info." };
  }
}
