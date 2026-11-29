import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/server/admin";
import { Badge, Card, CardHeader, CardTitle } from "@/components/ui/primitives";
import { getCredits } from "@/lib/server/credits";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Credits · ClientArena" };
// Always fetch fresh numbers. This renders on the server, so the browser only ever receives finished HTML:
// no API route, no client-side fetch, and the LiteLLM key never appears in the Network tab.
export const dynamic = "force-dynamic";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });

export default async function CreditsPage() {
  // Admin only: anyone without a valid admin session is sent to the admin sign-in page.
  const h = await headers();
  if (!isAdmin(new Request("http://localhost", { headers: { cookie: h.get("cookie") ?? "", authorization: h.get("authorization") ?? "" } }))) {
    redirect("/admin");
  }

  const result = await getCredits();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Credits</h1>
      <p className="mt-1 text-sm text-ink-400">LLM spend against the budget on this app&apos;s LiteLLM key. Live from LiteLLM on every visit.</p>

      {!result.ok ? (
        <p className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">{result.error}</p>
      ) : (
        <Body {...result.credits} />
      )}
    </div>
  );
}

function Body(c: Extract<Awaited<ReturnType<typeof getCredits>>, { ok: true }>["credits"]) {
  const pct = c.usedPct;
  const tone = pct == null ? "bg-brand-500" : pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Spent" value={money(c.spendUsd)} className="text-amber-200" />
        <Stat label="Total budget" value={c.budgetUsd == null ? "No limit" : money(c.budgetUsd)} />
        <Stat label="Remaining" value={c.remainingUsd == null ? "—" : money(c.remainingUsd)} className="text-emerald-200" />
      </div>

      {pct != null && (
        <Card className="mt-3 p-4">
          <div className="mb-2 flex items-baseline justify-between text-xs text-ink-400">
            <span>Budget used</span>
            <span className="font-mono text-ink-200">{pct.toFixed(1)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
            <div className={cn("h-full rounded-full transition-all", tone)} style={{ width: `${pct}%` }} />
          </div>
        </Card>
      )}

      <Card className="mt-3">
        <CardHeader>
          <CardTitle>Key details</CardTitle>
        </CardHeader>
        <dl className="divide-y divide-ink-800/80 text-sm">
          <Row label="Budget resets" value={c.budgetDuration ? `Every ${c.budgetDuration}${c.budgetResetAt ? ` (next ${date(c.budgetResetAt)})` : ""}` : "Never (fixed total)"} />
          <Row label="Key expires" value={c.expiresAt ? date(c.expiresAt) : "Never"} />
          <Row label="Rate limit" value={c.rpmLimit == null ? "None" : `${c.rpmLimit} requests / minute`} />
          <Row
            label="Models"
            value={
              c.models.length ? (
                <span className="flex flex-wrap justify-end gap-1">
                  {c.models.map((m) => (
                    <Badge key={m}>{m}</Badge>
                  ))}
                </span>
              ) : (
                "All"
              )
            }
          />
        </dl>
      </Card>
    </>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs text-ink-400">{label}</div>
      <div className={cn("mt-1 text-2xl font-semibold text-ink-100", className)}>{value}</div>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-ink-400">{label}</dt>
      <dd className="text-right text-ink-100">{value}</dd>
    </div>
  );
}
