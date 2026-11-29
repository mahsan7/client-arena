"use client";

import Link from "next/link";
import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getScenario } from "@/data/scenarios";
import { Badge, Card, CardHeader, CardTitle } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { OUTCOME_LABEL, explainMoney } from "@/lib/engine/outcome";
import { reportCardHtml } from "@/lib/report";
import { useTheme } from "@/lib/theme";
import type { SessionState } from "@/lib/session/reducer";
import { RUBRIC_LABELS, RUBRIC_SKILLS, type Scenario } from "@/lib/types";
import { cn, commitmentCostLabel, downloadFile, usd } from "@/lib/utils";

const OUTCOME = {
  saved: { label: "Account saved", tone: "from-emerald-500/25 to-emerald-500/5 border-emerald-500/40", text: "text-emerald-200", icon: "🏆" },
  at_risk: { label: "Account at risk", tone: "from-amber-500/25 to-amber-500/5 border-amber-500/40", text: "text-amber-200", icon: "⚠️" },
  lost: { label: "Account lost", tone: "from-rose-500/25 to-rose-500/5 border-rose-500/40", text: "text-rose-200", icon: "💔" },
};

const CHART = {
  dark: { grid: "#343b52", gridSoft: "#242a3d", label: "#c9cede", tick: "#a3aac0", muted: "#7d859e", tooltipBg: "#121521", saveLine: "#facc15", line: "#38bdf8" },
  light: { grid: "#b8bece", gridSoft: "#d7dbe5", label: "#30364a", tick: "#454c63", muted: "#5d6580", tooltipBg: "#ffffff", saveLine: "#ca8a04", line: "#0284c7" },
};

const END_REASON = { resolved: "Resolved by agreement", patience_zero: "Client ran out of patience", red_line: "A red line was crossed", turn_cap: "Out of time (6 turns)" };

export function DebriefView({
  scenario,
  state,
  onDownloadJson,
  replayHref,
  onViewTranscript,
}: {
  scenario: Scenario;
  state: SessionState;
  onDownloadJson?: () => void;
  replayHref?: string;
  onViewTranscript?: () => void;
}) {
  const chart = CHART[useTheme()];
  const d = state.debrief;
  if (!d) {
    const steps = state.ops.filter((o) => o.type === "agent_finished" && o.turn === state.turn && ["momentsAnalyst", "rewriteAgent", "reportWriter", "outcomeEngine"].includes(o.data.node));
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-ink-700 border-t-brand-500" />
        <h2 className="mt-6 text-xl font-semibold">The Debrief Analyst is writing your report…</h2>
        <p className="mt-2 text-sm text-ink-400">Outcome engine ‖ Moments analyst → Rewrite agent → Report writer</p>
        <ul className="mt-6 space-y-1 text-sm text-ink-300">
          {steps.map((s) => (s.type === "agent_finished" ? <li key={s.seq}>✓ {s.data.summary}</li> : null))}
        </ul>
      </div>
    );
  }
  const o = OUTCOME[d.outcome];
  const radar = RUBRIC_SKILLS.map((k) => ({ skill: RUBRIC_LABELS[k].replace(" orientation", "").replace(" awareness", ""), score: d.skillAverages[k] }));
  const patience = state.patienceHistory.map((p, i) => ({ turn: i, patience: p }));
  const next = getScenario(d.nextScenario.id);
  const calc = explainMoney(scenario, state, d);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div className={cn("rounded-2xl border bg-gradient-to-br p-6", o.tone)}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className={cn("text-sm font-semibold uppercase tracking-wider", o.text)}>
              {o.icon} {o.label}
            </div>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{d.headline}</h1>
            <p className="mt-2 max-w-2xl text-ink-200">{d.summary}</p>
            <p className="mt-2 text-xs text-ink-400">
              {scenario.title} · {state.endReason ? END_REASON[state.endReason] : ""} · {state.turn} turns
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-ink-950/50 px-2 py-3 sm:px-4">
              <div className="text-[11px] text-ink-400">Retained</div>
              <div className="text-lg font-semibold sm:text-2xl text-emerald-300">{usd(d.retainedUsd)}</div>
            </div>
            <div className="rounded-xl bg-ink-950/50 px-2 py-3 sm:px-4">
              <div className="text-[11px] text-ink-400">Margin leaked</div>
              <div className={cn("text-lg font-semibold sm:text-2xl", d.leakedUsd > 0 ? "text-amber-300" : "text-ink-200")}>{usd(d.leakedUsd)}</div>
            </div>
            <div className="rounded-xl bg-ink-950/50 px-2 py-3 sm:px-4">
              <div className="text-[11px] text-ink-400">Score</div>
              <div className="text-lg font-semibold sm:text-2xl text-ink-100">{d.overallScore}</div>
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => downloadFile(`report-card-${scenario.id}-${state.sessionId}.html`, reportCardHtml(scenario, state), "text/html")}>📄 Download report card</Button>
          {onDownloadJson && (
            <Button variant="secondary" onClick={onDownloadJson}>
              ⬇ Session JSON
            </Button>
          )}
          {replayHref && (
            <Link href={replayHref} className={buttonVariants({ variant: "secondary" })}>
              ▶ Replay this session
            </Link>
          )}
          {onViewTranscript && (
            <Button variant="ghost" onClick={onViewTranscript}>
              View session & agent ops
            </Button>
          )}
          <Link href={`/play/${scenario.id}`} className={buttonVariants({ variant: "ghost" })}>
            ↻ Play again
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>How Retained and Margin leaked are calculated</CardTitle>
        </CardHeader>
        <div className="grid gap-5 p-4 text-sm md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Retained {usd(d.retainedUsd)}</div>
            <div className="rounded-lg bg-ink-950/60 px-3 py-2 font-mono text-ink-100">{calc.retained.formula}</div>
            <p className="text-ink-200">
              <span className="text-ink-400">Why {OUTCOME_LABEL[d.outcome]}: </span>
              {calc.retained.reason}
            </p>
            <p className="text-xs text-ink-400">{calc.retained.rule}</p>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">Margin leaked {usd(d.leakedUsd)}</div>
            <div className="rounded-lg bg-ink-950/60 px-3 py-2 font-mono text-ink-100">{calc.leaked.formula}</div>
            {calc.leaked.items.length > 0 && (
              <ul className="space-y-1 text-ink-200">
                {calc.leaked.items.map((c, i) => (
                  <li key={i}>
                    <span className="font-mono text-amber-300">{usd(c.costUsd)}</span> {c.text} <span className="text-xs text-ink-400">({c.note})</span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="list-disc space-y-0.5 pl-4 text-xs text-ink-400">
              {calc.leaked.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="text-xs text-ink-300">{calc.leaked.note}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Skills radar (0–4)</CardTitle>
          </CardHeader>
          <div className="h-72 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke={chart.grid} />
                <PolarAngleAxis dataKey="skill" tick={{ fill: chart.label, fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 4]} tickCount={5} tick={{ fill: chart.muted, fontSize: 10 }} axisLine={false} />
                <Radar dataKey="score" stroke="#ff8a2a" fill="#ff8a2a" fillOpacity={0.35} isAnimationActive={false} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Client patience over time</CardTitle>
          </CardHeader>
          <div className="h-72 p-2 pr-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={patience} margin={{ top: 10, left: -10 }}>
                <CartesianGrid stroke={chart.gridSoft} strokeDasharray="3 3" />
                <XAxis dataKey="turn" tick={{ fill: chart.tick, fontSize: 11 }} label={{ value: "turn", fill: chart.muted, fontSize: 11, position: "insideBottomRight", offset: -2 }} />
                <YAxis domain={[0, 100]} tick={{ fill: chart.tick, fontSize: 11 }} />
                <ReferenceLine y={40} stroke={chart.saveLine} strokeDasharray="4 4" label={{ value: "save line", fill: chart.saveLine, fontSize: 10, position: "right" }} />
                <Tooltip contentStyle={{ background: chart.tooltipBg, border: `1px solid ${chart.grid}`, borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="patience" stroke={chart.line} strokeWidth={2.5} dot={{ r: 4, fill: chart.line }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="border-violet-500/30">
        <CardHeader className="bg-violet-500/5">
          <CardTitle className="text-violet-300">🔓 The client&apos;s hidden agenda, revealed</CardTitle>
        </CardHeader>
        <div className="grid gap-4 p-4 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-sm text-ink-100">{d.hiddenAgenda.summary}</p>
            {d.hiddenAgenda.variation && <p className="mt-2 text-xs text-ink-400">This session&apos;s twist on the agenda: {d.hiddenAgenda.variation}</p>}
          </div>
          <ul className="space-y-1.5 text-sm">
            {d.hiddenAgenda.goals.map((g) => (
              <li key={g.label} className={g.met ? "text-emerald-300" : "text-rose-300/80"}>
                {g.met ? "✓" : "✗"} {g.label}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <div className={`grid gap-5 ${d.worst && d.best ? "lg:grid-cols-2" : ""}`}>
        {d.worst && (
          <Card>
            <CardHeader>
              <CardTitle>Weakest reply · turn {d.worst.turn}</CardTitle>
              <Badge tone="red">fix this</Badge>
            </CardHeader>
            <div className="space-y-3 p-4 text-sm">
              <blockquote className="border-l-2 border-rose-500/60 pl-3 text-ink-200">“{d.worst.text}”</blockquote>
              <p className="text-xs text-ink-400">{d.worst.why}</p>
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                <div className="mb-1 text-xs font-semibold text-emerald-300">How a pro would say it</div>
                <p className="text-ink-100">{d.worst.proRewrite}</p>
              </div>
            </div>
          </Card>
        )}
        {d.best && (
          <Card>
            <CardHeader>
              <CardTitle>Best reply · turn {d.best.turn}</CardTitle>
              <Badge tone="green">keep doing this</Badge>
            </CardHeader>
            <div className="space-y-3 p-4 text-sm">
              <blockquote className="border-l-2 border-emerald-500/60 pl-3 text-ink-200">“{d.best.text}”</blockquote>
              <p className="text-xs text-ink-400">{d.best.why}</p>
              {d.best.proRewrite && (
                <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3">
                  <div className="mb-1 text-xs font-semibold text-sky-300">Even sharper</div>
                  <p className="text-ink-100">{d.best.proRewrite}</p>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Key moments</CardTitle>
          </CardHeader>
          <ol className="space-y-3 p-4">
            {d.keyMoments.map((m, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold", m.impact === "positive" ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300")}>
                  {m.turn}
                </span>
                <div>
                  <div className="font-medium text-ink-100">{m.title}</div>
                  <div className="text-ink-300">{m.detail}</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Coaching</CardTitle>
          </CardHeader>
          <div className="space-y-3 p-4 text-sm">
            {d.strengths.length === 0 && d.improvements.length === 0 && (
              <p className="text-xs text-ink-400">Coaching notes couldn’t be generated for this session. The weakest-reply feedback above still applies.</p>
            )}
            {d.strengths.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-semibold text-emerald-300">Strengths</div>
                <ul className="list-disc space-y-0.5 pl-4 text-ink-200">
                  {d.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {d.improvements.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-semibold text-amber-300">To improve</div>
                <ul className="list-disc space-y-0.5 pl-4 text-ink-200">
                  {d.improvements.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded-lg bg-ink-850 p-2.5 text-xs text-ink-300">
              <span className="font-semibold text-ink-200">Manager note: </span>
              {d.managerNote}
            </div>
          </div>
        </Card>
      </div>

      {state.commitments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Commitments you made</CardTitle>
            <span className="text-xs text-amber-300">{usd(d.leakedUsd)} leaked</span>
          </CardHeader>
          <ul className="divide-y divide-ink-800 text-sm">
            {state.commitments.map((c, i) => (
              <li key={i} className="flex items-start justify-between gap-4 px-4 py-2">
                <div>
                  <div className="text-ink-100">{c.text}</div>
                  <div className="text-xs text-ink-400">{c.note}</div>
                </div>
                <span className={cn("shrink-0 font-mono", c.costUsd ? "text-amber-300" : "text-emerald-300")}>{commitmentCostLabel(c)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {next && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-700 bg-ink-900/70 p-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">Practise next</div>
            <div className="mt-1 text-lg font-semibold">{next.title}</div>
            <div className="text-sm text-ink-300">{d.nextScenario.reason}</div>
          </div>
          <Link href={`/play/${next.id}`} className={buttonVariants({ size: "lg" })}>
            Play {next.title} →
          </Link>
        </div>
      )}
    </div>
  );
}
