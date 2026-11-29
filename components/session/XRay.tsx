"use client";

import type { SessionState } from "@/lib/session/reducer";
import type { Scenario } from "@/lib/types";
import { cn, commitmentCostLabel, tint, usd } from "@/lib/utils";

const MOOD_STYLE: Record<string, { color: string; label: string }> = {
  cooperative: { color: "#34d399", label: "Cooperative" },
  guarded: { color: "#facc15", label: "Guarded" },
  angry: { color: "#fb923c", label: "Angry" },
  "ready to walk": { color: "#f43f5e", label: "Ready to walk" },
};

export function PatienceBar({ value, delta }: { value: number; delta?: number }) {
  const color = value >= 70 ? "#34d399" : value >= 40 ? "#facc15" : value >= 15 ? "#fb923c" : "#f43f5e";
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-ink-300">Patience</span>
        <span className="font-mono">
          <span className="text-base font-semibold text-ink-100">{value}</span>
          <span className="text-ink-400">/100</span>
          {delta ? <span className={cn("ml-1.5", delta > 0 ? "text-emerald-400" : "text-rose-400")}>{delta > 0 ? `+${delta}` : delta}</span> : null}
        </span>
      </div>
      <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink-800">
        {[15, 40, 70].map((m) => (
          <span key={m} className="absolute top-0 h-full w-px bg-ink-950/80" style={{ left: `${m}%` }} />
        ))}
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color, boxShadow: `0 0 12px ${color}` }} />
      </div>
    </div>
  );
}

/** One-line X-Ray readout shown in the collapsed accordion header. */
export function XRaySummary({ state }: { state: SessionState }) {
  const mood = MOOD_STYLE[state.mood] ?? MOOD_STYLE.guarded;
  const color = state.patience >= 70 ? "#34d399" : state.patience >= 40 ? "#facc15" : state.patience >= 15 ? "#fb923c" : "#f43f5e";
  return (
    <span className="flex items-center gap-2 text-[11px]">
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-ink-800">
        <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${state.patience}%`, background: color }} />
      </span>
      <span className="font-mono text-ink-100">{state.patience}</span>
      <span className="tint-text font-medium" style={tint(mood.color)}>
        ● {mood.label}
      </span>
    </span>
  );
}

export function XRay({ state, scenario }: { state: SessionState; scenario: Scenario }) {
  const mood = MOOD_STYLE[state.mood] ?? MOOD_STYLE.guarded;
  const leaked = state.commitments.reduce((s, c) => s + c.costUsd, 0);
  const triggerCounts = state.triggersHit.reduce<Record<string, number>>((acc, id) => ({ ...acc, [id]: (acc[id] ?? 0) + 1 }), {});
  return (
    <div className="space-y-3 px-3 py-3 text-xs">
      <PatienceBar value={state.patience} delta={state.patienceDelta} />
      <div className="flex items-center justify-between">
        <span className="text-ink-300">Mood fed to the client</span>
        <span className="tint-text font-medium" style={tint(mood.color)}>
          ● {mood.label}
        </span>
      </div>
      <div>
        <div className="mb-1 text-ink-300">Hidden goals</div>
        <ul className="space-y-1">
          {scenario.hidden.primaryGoals.map((g) => (
            <li key={g.id} className={cn("flex items-start gap-1.5", state.goals[g.id] ? "text-emerald-300" : "text-ink-200")}>
              <span>{state.goals[g.id] ? "✓" : "○"}</span>
              <span>
                {g.label} <span className="text-[10px] text-brand-300">primary</span>
              </span>
            </li>
          ))}
          {scenario.hidden.secondaryGoals.map((g) => (
            <li key={g.id} className={cn("flex items-start gap-1.5", state.goals[g.id] ? "text-emerald-300" : "text-ink-400")}>
              <span>{state.goals[g.id] ? "✓" : "○"}</span>
              <span>{g.label}</span>
            </li>
          ))}
        </ul>
      </div>
      {Object.keys(triggerCounts).length > 0 && (
        <div>
          <div className="mb-1 text-ink-300">Triggers hit</div>
          <div className="flex flex-wrap gap-1">
            {Object.entries(triggerCounts).map(([id, n]) => {
              const t = scenario.hidden.triggers.find((x) => x.id === id);
              if (!t) return null;
              return (
                <span key={id} className={cn("rounded-full border px-2 py-0.5", t.delta > 0 ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300")}>
                  {t.label} {t.delta > 0 ? `+${t.delta}` : t.delta}
                  {n > 1 ? ` ×${n}` : ""}
                </span>
              );
            })}
          </div>
        </div>
      )}
      {state.redLinesCrossed.length > 0 && (
        <div className="rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-1.5 text-rose-200">
          Red line crossed: {state.redLinesCrossed.map((id) => scenario.hidden.redLines.find((r) => r.id === id)?.description ?? id).join("; ")}
        </div>
      )}
      <div>
        <div className="mb-1 flex justify-between text-ink-300">
          <span>Commitments</span>
          <span className={leaked > 0 ? "text-amber-300" : "text-ink-400"}>leaked {usd(leaked)}</span>
        </div>
        {state.commitments.length === 0 ? (
          <div className="text-ink-400">No promises yet.</div>
        ) : (
          <ul className="space-y-1">
            {state.commitments.map((c, i) => (
              <li key={i} className="flex items-start justify-between gap-2">
                <span className="text-ink-200">{c.text}</span>
                <span className={cn("shrink-0 font-mono", c.costUsd > 0 ? "text-amber-300" : "text-emerald-300")}>{commitmentCostLabel(c)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
