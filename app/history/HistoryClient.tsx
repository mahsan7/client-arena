"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SCENARIOS, getScenario } from "@/data/scenarios";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { SCHEMA_VERSION, type SessionFile } from "@/lib/session/events";
import { fetchSession } from "@/lib/sources/replay";
import type { SessionSummary } from "@/lib/store/types";
import { cn, downloadFile, formatDuration, usd } from "@/lib/utils";
import { useAdmin } from "@/lib/useAdmin";
import { historyVersion } from "@/lib/visitor";

const OUTCOME_BADGE: Record<string, { tone: "green" | "amber" | "red" | "neutral" | "sky"; label: string }> = {
  saved: { tone: "green", label: "Saved" },
  at_risk: { tone: "amber", label: "At risk" },
  lost: { tone: "red", label: "Lost" },
  abandoned: { tone: "neutral", label: "Abandoned" },
  live: { tone: "sky", label: "In progress" },
};
const MODE_LABEL: Record<string, string> = { play: "Played", "watch-rookie": "Watch Rookie", "watch-pro": "Watch Pro" };

function RowActions({
  row,
  onDownload,
  onDelete,
  deleting,
}: {
  row: SessionSummary;
  onDownload: (r: SessionSummary) => Promise<void>;
  /** Only passed for admins, and never for built-in featured sessions. */
  onDelete?: (r: SessionSummary) => Promise<void>;
  deleting?: boolean;
}) {
  return (
    <div className="flex shrink-0 justify-end gap-1">
      <Link href={`/replay/${row.id}`} className={buttonVariants({ size: "sm" })}>
        ▶ Replay
      </Link>
      {row.outcome && (
        <Link href={`/replay/${row.id}?view=debrief`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
          Debrief
        </Link>
      )}
      <Button size="sm" variant="ghost" onClick={() => void onDownload(row)} title="Download JSON">
        ⬇
      </Button>
      {onDelete && (
        <Button size="sm" variant="danger" onClick={() => void onDelete(row)} disabled={deleting} title="Permanently delete this session">
          {deleting ? "Deleting…" : "Delete"}
        </Button>
      )}
    </div>
  );
}

export function HistoryClient({ featured }: { featured: SessionSummary[] }) {
  const [tab, setTab] = useState<string>("all");
  const [mode, setMode] = useState("");
  const [outcome, setOutcome] = useState("");
  const [items, setItems] = useState<SessionSummary[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(0);
  /** cursors[i] is the cursor that fetches page i; the API only pages forward, so Previous replays these. */
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const admin = useAdmin() === true;
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const pinned =
    page === 0 ? featured.filter((f) => (tab === "all" || f.scenarioId === tab) && (!mode || f.mode === mode) && (!outcome || f.outcome === outcome)) : [];

  const load = useCallback(
    async (cursor?: string) => {
      setLoading(true);
      setError(null);
      const qs = new URLSearchParams();
      if (tab !== "all") qs.set("scenarioId", tab);
      if (mode) qs.set("mode", mode);
      if (outcome) qs.set("outcome", outcome);
      qs.set("limit", String(pageSize));
      if (cursor) qs.set("cursor", cursor);
      // The public list is CDN-cached; admins just deleted things and need a fresh one.
      if (admin) qs.set("_", String(Date.now()));
      // Same for anyone who just played: bust the cache once per change so their new session shows up immediately.
      else if (historyVersion()) qs.set("_", historyVersion());
      try {
        const res = await fetch(`/api/sessions?${qs}`, { cache: "no-store" });
        if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not load history");
        const data = (await res.json()) as { items: SessionSummary[]; next?: string };
        setItems(data.items);
        setNext(data.next);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [tab, mode, outcome, pageSize, admin],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(0);
    setCursors([undefined]);
    void load();
  }, [load]);

  const goNext = () => {
    if (!next) return;
    setCursors((prev) => [...prev.slice(0, page + 1), next]);
    setPage(page + 1);
    void load(next);
  };

  const goPrev = () => {
    if (page === 0) return;
    setPage(page - 1);
    void load(cursors[page - 1]);
  };

  const download = async (row: SessionSummary) => {
    const f: SessionFile | null = row.featured
      ? await fetch(`/api/featured/${row.id}`)
          .then((r) => (r.ok ? (r.json() as Promise<SessionFile>) : null))
          .catch(() => null)
      : await fetchSession(row.id).catch(() => null);
    if (!f) return;
    downloadFile(`clientarena-${row.scenarioId}-${row.id}.json`, JSON.stringify({ ...f, schemaVersion: f.schemaVersion ?? SCHEMA_VERSION }, null, 1));
  };

  const remove = async (row: SessionSummary) => {
    const title = getScenario(row.scenarioId)?.title ?? row.scenarioId;
    if (!window.confirm(`Permanently delete this session (${title}, ${new Date(row.createdAt).toLocaleString()})?\n\nThis removes its replay and debrief for good and cannot be undone.`)) return;
    setDeleting(row.id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/admin/sessions/${encodeURIComponent(row.id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not delete the session");
      setItems((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };
  const deleteProps = (r: SessionSummary) => (admin && !r.featured ? { onDelete: remove, deleting: deleting === r.id } : {});

  const rows = [...pinned, ...items];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Session history</h1>
          <p className="mt-1 text-sm text-ink-400">Every session ever started, played or watched, finished or abandoned. Replays make no AI calls.</p>
        </div>
        <Link href="/replay/file" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          ⬆ Replay a JSON file
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select value={tab} onChange={(e) => setTab(e.target.value)} className="h-9 rounded-lg border border-ink-700 bg-ink-900 px-2 text-xs text-ink-200">
          <option value="all">All scenarios</option>
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title.replace(/^The /, "")}
            </option>
          ))}
        </select>
        <select value={mode} onChange={(e) => setMode(e.target.value)} className="h-9 rounded-lg border border-ink-700 bg-ink-900 px-2 text-xs text-ink-200">
          <option value="">All modes</option>
          <option value="play">Played</option>
          <option value="watch-rookie">Watch Rookie</option>
          <option value="watch-pro">Watch Pro</option>
        </select>
        <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className="h-9 rounded-lg border border-ink-700 bg-ink-900 px-2 text-xs text-ink-200">
          <option value="">All outcomes</option>
          <option value="saved">Saved</option>
          <option value="at_risk">At risk</option>
          <option value="lost">Lost</option>
          <option value="abandoned">Abandoned</option>
        </select>
      </div>

      {deleteError && <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-sm text-rose-200">{deleteError}</p>}

      <Card className={cn("mt-4 overflow-x-auto transition-opacity", loading && rows.length > 0 && "opacity-60 delay-150")}>
        <div className="divide-y divide-ink-800/80 md:hidden">
          {rows.map((r) => {
            const status = r.status === "completed" ? (r.outcome ?? "abandoned") : r.status;
            const ob = OUTCOME_BADGE[status] ?? OUTCOME_BADGE.abandoned;
            return (
              <div key={r.id} className={cn("space-y-2 px-4 py-3", r.featured && "bg-brand-500/[0.04]")}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-ink-100">{getScenario(r.scenarioId)?.title ?? r.scenarioId}</div>
                    <div className="text-xs text-ink-400">
                      {MODE_LABEL[r.mode] ?? r.mode} · {r.model ? `${r.model === "mock" ? "Mock" : r.model} · ` : ""}{r.turns} turns ·{" "}
                      {r.featured ? "Featured" : new Date(r.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                    </div>
                  </div>
                  <Badge tone={ob.tone}>{ob.label}</Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-3 whitespace-nowrap font-mono text-xs">
                    <span className="text-emerald-300">{usd(r.retainedUsd)}</span>
                    <span className="text-amber-300">−{usd(r.leakedUsd)}</span>
                    <span className="text-ink-300">{r.overallScore ?? "—"} pts</span>
                  </div>
                  <RowActions row={r} onDownload={download} {...deleteProps(r)} />
                </div>
              </div>
            );
          })}
          {loading &&
            rows.length === 0 &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={`msk${i}`} className="px-4 py-3">
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
        </div>
        <table className="hidden w-full min-w-[900px] text-sm md:table">
          <thead>
            <tr className="border-b border-ink-700 text-left text-[11px] uppercase tracking-wider text-ink-400">
              <th className="px-4 py-2.5 font-medium">When</th>
              <th className="px-2 py-2.5 font-medium">Scenario</th>
              <th className="px-2 py-2.5 font-medium">Mode</th>
              <th className="px-2 py-2.5 font-medium">Model</th>
              <th className="px-2 py-2.5 font-medium">Outcome</th>
              <th className="px-2 py-2.5 text-right font-medium">Turns</th>
              <th className="px-2 py-2.5 text-right font-medium">Retained</th>
              <th className="px-2 py-2.5 text-right font-medium">Leaked</th>
              <th className="px-2 py-2.5 text-right font-medium">Score</th>
              <th className="px-2 py-2.5 text-right font-medium">Duration</th>
              <th className="px-4 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const status = r.status === "completed" ? (r.outcome ?? "abandoned") : r.status;
              const ob = OUTCOME_BADGE[status] ?? OUTCOME_BADGE.abandoned;
              return (
                <tr key={r.id} className={cn("border-b border-ink-800/80 hover:bg-ink-850/60", r.featured && "bg-brand-500/[0.04]")}>
                  <td className="px-4 py-2.5 text-ink-300">
                    {r.featured ? <Badge tone="brand">★ Featured</Badge> : new Date(r.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                  <td className="px-2 py-2.5 text-ink-100">{getScenario(r.scenarioId)?.title ?? r.scenarioId}</td>
                  <td className="px-2 py-2.5 text-ink-300">{MODE_LABEL[r.mode] ?? r.mode}</td>
                  <td className="px-2 py-2.5 font-mono text-xs text-ink-300">{r.model ? (r.model === "mock" ? "Mock" : r.model) : "—"}</td>
                  <td className="px-2 py-2.5">
                    <Badge tone={ob.tone}>{ob.label}</Badge>
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono text-ink-300">{r.turns}</td>
                  <td className="px-2 py-2.5 text-right font-mono text-emerald-300">{usd(r.retainedUsd)}</td>
                  <td className="px-2 py-2.5 text-right font-mono text-amber-300">{usd(r.leakedUsd)}</td>
                  <td className="px-2 py-2.5 text-right font-mono text-ink-200">{r.overallScore ?? "—"}</td>
                  <td className="px-2 py-2.5 text-right text-ink-400">{formatDuration(r.durationMs)}</td>
                  <td className="px-4 py-2.5">
                    <RowActions row={r} onDownload={download} {...deleteProps(r)} />
                  </td>
                </tr>
              );
            })}
            {loading &&
              rows.length === 0 &&
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={`sk${i}`} className="border-b border-ink-800/80">
                  <td colSpan={11} className="px-4 py-3">
                    <Skeleton className="h-5 w-full" />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!loading && error && (
          <div className="flex flex-col items-center gap-2 p-8 text-sm text-rose-200">
            {error}
            <Button size="sm" variant="secondary" onClick={() => void load(cursors[page])}>
              Retry
            </Button>
            {pinned.length > 0 && <span className="text-xs text-ink-400">Featured sessions above still work offline.</span>}
          </div>
        )}
        {!loading && !error && rows.length === 0 && (
          <div className="flex flex-col items-center gap-3 p-10 text-sm text-ink-300">
            No sessions yet. Be the first to play {tab === "all" ? "a scenario" : "this scenario"}.
            <Link href={tab === "all" ? "/scenarios" : `/play/${tab}`} className={buttonVariants({ size: "sm" })}>
              Play now
            </Link>
          </div>
        )}
      </Card>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-400">
        <span>Page {page + 1}</span>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="h-9 rounded-lg border border-ink-700 bg-ink-900 px-2 text-xs text-ink-200"
            >
              {[10, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <Button size="sm" variant="secondary" onClick={goPrev} disabled={loading || page === 0}>
            ← Previous
          </Button>
          <Button size="sm" variant="secondary" onClick={goNext} disabled={loading || !next}>
            Next →
          </Button>
        </div>
      </div>
    </div>
  );
}
