"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HOME_DEMO as SCRIPTS } from "@/data/homeDemo";
import type { DemoLine, DemoNodeId, DemoStep } from "@/data/homeDemoTypes";
import { AGENT_META } from "@/lib/agentMeta";
import { cn, tint, usd } from "@/lib/utils";

type NodeId = DemoNodeId;
type Line = DemoLine;
type Step = DemoStep;

const NODES: Record<NodeId, { label: string; emoji: string; color: string }> = {
  you: { label: "You", emoji: "🙋", color: AGENT_META.trainee.color },
  observer: { label: "Observer", emoji: AGENT_META.observer.emoji, color: AGENT_META.observer.color },
  director: { label: "Director", emoji: AGENT_META.director.emoji, color: AGENT_META.director.color },
  engine: { label: "Patience engine", emoji: AGENT_META.engine.emoji, color: AGENT_META.engine.color },
  client: { label: "Client", emoji: AGENT_META.client.emoji, color: AGENT_META.client.color },
  stakeholder: { label: "Stakeholder", emoji: AGENT_META.stakeholder.emoji, color: AGENT_META.stakeholder.color },
  referee: { label: "Referee", emoji: AGENT_META.referee.emoji, color: AGENT_META.referee.color },
  coach: { label: "Coach", emoji: AGENT_META.coach.emoji, color: AGENT_META.coach.color },
};

const COLUMNS: NodeId[][] = [["you"], ["observer", "director"], ["engine"], ["client", "stakeholder"], ["referee"], ["coach"]];

const stepMs = (s: Step) => (s.line.kind === "chat" ? 3000 : 800);
const HOLD_MS = 5000;
const MAX_LINES = 14;

function patienceTone(p: number) {
  if (p >= 70) return { bar: "bg-emerald-400", text: "text-emerald-300", mood: "cooperative" };
  if (p >= 40) return { bar: "bg-amber-400", text: "text-amber-300", mood: "guarded" };
  if (p >= 15) return { bar: "bg-rose-400", text: "text-rose-300", mood: "angry" };
  return { bar: "bg-rose-500", text: "text-rose-300", mood: "ready to walk" };
}

export function OrchestrationDemo() {
  const [scriptIdx, setScriptIdx] = useState(0);
  const [applied, setApplied] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const script = SCRIPTS[scriptIdx];
  const done = applied >= script.steps.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const id = window.setTimeout(
      () => {
        if (done) {
          setScriptIdx((i) => (i + 1) % SCRIPTS.length);
          setApplied(0);
        } else setApplied((n) => n + 1);
      },
      done ? HOLD_MS : stepMs(script.steps[applied]),
    );
    return () => window.clearTimeout(id);
  }, [applied, done, paused, reducedMotion, script]);

  const shown = reducedMotion ? script.steps.length : applied;
  const steps = script.steps.slice(0, shown);
  const current = steps[steps.length - 1];
  const active = new Set<NodeId>(current?.active ?? []);
  const visited = new Set<NodeId>(steps.flatMap((s) => s.active));
  const patience = steps.reduce((p, s) => s.patience ?? p, script.patience);
  const leaked = steps.reduce((v, s) => s.leaked ?? v, script.leaked);
  const turn = current?.turn ?? 0;
  const toolCalls = steps.reduce((n, s) => n + (s.turn === turn ? (s.tools ?? 0) : 0), 0);
  const lines = [script.opener, ...steps.map((s) => s.line)].slice(-MAX_LINES);
  const firstLineIdx = steps.length + 1 - lines.length;
  const tone = patienceTone(patience);
  const finished = shown >= script.steps.length;

  const choose = (i: number) => {
    setScriptIdx(i);
    setApplied(0);
  };

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-900/80 shadow-[0_30px_80px_-30px_rgb(255_138_42/0.35)] backdrop-blur"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/70 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-300">
          <span className={cn("h-2 w-2 rounded-full", paused ? "bg-ink-400" : "animate-pulse bg-rose-500")} />
          {paused ? "Paused" : "Agent Ops"} · {finished ? "Debrief" : turn === 0 ? "Opening" : `Turn ${turn} of ${script.turns}`}
        </div>
        <div className="inline-flex gap-1 rounded-lg border border-ink-700 bg-ink-950/60 p-0.5">
          {SCRIPTS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => choose(i)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                i === scriptIdx ? (s.id === "rookie" ? "bg-rose-500/20 text-rose-200" : "bg-emerald-500/20 text-emerald-200") : "text-ink-400 hover:text-ink-200",
              )}
            >
              {s.tab}
            </button>
          ))}
        </div>
      </div>

      <div className="border-b border-ink-700/70 px-3 py-3">
        <div className="flex items-stretch gap-1">
          {COLUMNS.map((col, ci) => (
            <div key={ci} className="flex min-w-0 flex-1 items-center gap-1">
              {ci > 0 && <Edge loop={ci === 4 && !!current?.loop} lit={col.some((n) => active.has(n))} />}
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                {col.map((n) => (
                  <GraphNode key={n} id={n} state={active.has(n) ? "active" : visited.has(n) ? "done" : "idle"} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-ink-700/70 border-b border-ink-700/70 text-center">
        <div className="px-2 py-2">
          <div className="text-[10px] uppercase tracking-wider text-ink-400">Client patience</div>
          <div className={cn("text-lg font-semibold tabular-nums", tone.text)}>{patience}</div>
          <div className="mx-auto mt-1 h-1 w-20 overflow-hidden rounded-full bg-ink-800">
            <div className={cn("h-full rounded-full transition-all duration-700", tone.bar)} style={{ width: `${patience}%` }} />
          </div>
          <div className="mt-0.5 text-[10px] text-ink-400">{tone.mood}</div>
        </div>
        <div className="px-2 py-2">
          <div className="text-[10px] uppercase tracking-wider text-ink-400">Margin leaked</div>
          <div
            key={`${script.id}-${leaked}`}
            className={cn("animate-fade-in text-lg font-semibold tabular-nums", leaked > 0 ? "text-rose-300" : "text-emerald-300")}
          >
            {usd(leaked)}
          </div>
          <div className="text-[10px] text-ink-400">priced in code</div>
        </div>
        <div className="px-2 py-2">
          <div className="text-[10px] uppercase tracking-wider text-ink-400">Tool calls</div>
          <div className="text-lg font-semibold tabular-nums text-sky-300">{toolCalls}</div>
          <div className="text-[10px] text-ink-400">this turn</div>
        </div>
      </div>

      <div className="flex h-[292px] flex-col justify-end gap-1.5 overflow-hidden px-3 py-3 [mask-image:linear-gradient(to_bottom,transparent,black_14%)]">
        {lines.map((l, i) => (
          <LogLine key={`${script.id}-${firstLineIdx + i}`} line={l} />
        ))}
      </div>

      <div className="flex min-h-[52px] items-center justify-between gap-3 border-t border-ink-700/70 px-4 py-2.5 text-xs">
        {finished ? (
          <span
            key={script.id}
            className={cn("animate-fade-in font-medium", script.verdict.tone === "bad" ? "text-rose-300" : "text-emerald-300")}
          >
            {script.verdict.tone === "bad" ? "✗ " : "✓ "}
            {script.verdict.text}
          </span>
        ) : (
          <span className="text-ink-400">
            Replayed from a real {script.id === "rookie" ? "Rookie" : "Pro"} run of “{script.source.scenario}”. Live sessions stream these same events.
          </span>
        )}
        <Link href="/scenarios" className="shrink-0 font-medium text-brand-300 hover:text-brand-200">
          Run it live →
        </Link>
      </div>
    </div>
  );
}

function GraphNode({ id, state }: { id: NodeId; state: "active" | "done" | "idle" }) {
  const n = NODES[id];
  const style =
    state === "active"
      ? { borderColor: n.color, background: `${n.color}26`, boxShadow: `0 0 18px -3px ${n.color}` }
      : state === "done"
        ? { borderColor: `${n.color}80` }
        : undefined;
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 text-center transition-all duration-300",
        state === "idle" ? "border-ink-700 opacity-45" : "opacity-100",
        state === "active" && "scale-[1.06]",
      )}
      style={style}
      title={n.label}
    >
      <span className="text-base leading-none sm:text-sm">{n.emoji}</span>
      <span className="hidden w-full truncate text-[10px] font-medium leading-tight text-ink-200 sm:block">{n.label}</span>
    </div>
  );
}

function Edge({ lit, loop }: { lit: boolean; loop: boolean }) {
  return (
    <span
      className={cn(
        "shrink-0 text-[11px] font-bold transition-colors duration-300",
        loop ? "text-rose-400" : lit ? "text-brand-400" : "text-ink-600",
      )}
      title={loop ? "Critic loop: Referee sends the draft back for one rewrite" : undefined}
    >
      {loop ? "⇄" : "›"}
    </span>
  );
}

function LogLine({ line }: { line: Line }) {
  const n = NODES[line.from];
  if (line.kind === "chat") {
    const mine = line.from === "you";
    return (
      <div className={cn("flex animate-fade-in", mine && "justify-end")}>
        <div
          className={cn(
            "max-w-[88%] rounded-xl px-3 py-1.5 text-[12.5px] leading-snug",
            mine ? "rounded-br-sm bg-sky-500/15 text-ink-100" : "rounded-bl-sm bg-ink-800 text-ink-100",
          )}
        >
          <div className="tint-text text-[10px] font-semibold" style={tint(n.color)}>
            {line.name}
          </div>
          <span className="line-clamp-4">{line.text}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex animate-fade-in gap-2 font-mono text-[11px] leading-snug">
      <span className="tint-text shrink-0 font-semibold" style={tint(n.color)}>
        {n.emoji} {n.label}
      </span>
      <span
        className={cn(
          "min-w-0",
          line.kind === "reject" ? "text-rose-300" : line.kind === "ok" ? "text-emerald-300" : line.kind === "decision" ? "text-violet-300" : "text-ink-300",
        )}
      >
        {line.text}
      </span>
    </div>
  );
}
