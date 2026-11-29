"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AGENT_META } from "@/lib/agentMeta";
import { cn, tint, usd } from "@/lib/utils";

type NodeId = "you" | "observer" | "director" | "engine" | "client" | "stakeholder" | "referee" | "coach";
type LineKind = "chat" | "tool" | "decision" | "graph" | "reject" | "ok";
type Line = { from: NodeId; kind: LineKind; text: string; name?: string };
type Step = { active: NodeId[]; line: Line; patience?: number; leaked?: number; loop?: boolean };
type Script = {
  id: "rookie" | "pro";
  tab: string;
  turn: string;
  patience: number;
  opener: Line;
  steps: Step[];
  verdict: { tone: "bad" | "good"; text: string };
};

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

const FAN_OUT: Step["active"] = ["observer", "director"];

const SCRIPTS: Script[] = [
  {
    id: "rookie",
    tab: "Rookie reply",
    turn: "Turn 1",
    patience: 55,
    opener: {
      from: "client",
      kind: "chat",
      name: "Priya · Product Owner",
      text: "There's no SSO and no audit logs. We're a fintech, it was obviously implied. I need both before the 12th.",
    },
    steps: [
      { active: ["you"], line: { from: "you", kind: "chat", name: "You", text: "Totally get it. We'll squeeze SSO in before launch, no extra charge." } },
      { active: FAN_OUT, line: { from: "director", kind: "graph", text: "fan-out: Observer and Director run in parallel" } },
      { active: FAN_OUT, line: { from: "observer", kind: "tool", text: "score_rubric → avg 1.8/4 · commercial 0/4" } },
      { active: FAN_OUT, leaked: 9360, line: { from: "observer", kind: "tool", text: "price_commitment(free_work, 120h) → $9,360 unbilled at $78/h" } },
      { active: FAN_OUT, line: { from: "observer", kind: "tool", text: "check_capacity(120h, 2 wks) → core squad fully booked" } },
      { active: ["director"], line: { from: "director", kind: "decision", text: "continue · holding the CFO twist for turn 3" } },
      { active: ["engine"], patience: 60, line: { from: "engine", kind: "graph", text: "join → patience 55 → 60. She likes free work." } },
      { active: ["client"], line: { from: "client", kind: "tool", text: "lookup_contract(SOW-2.4) → audit logging excluded too" } },
      { active: ["referee"], loop: true, line: { from: "referee", kind: "reject", text: "leak_check ✗ draft mentions the hidden “Halden Bank pilot” → rewrite 1/1" } },
      { active: ["client"], loop: true, line: { from: "client", kind: "tool", text: "rewriting the reply without the hidden agenda…" } },
      { active: ["referee"], line: { from: "referee", kind: "ok", text: "validate_citations(SOW-2.4) ✓ · leak_check ✓ approved" } },
      { active: ["client"], line: { from: "client", kind: "chat", name: "Priya · Product Owner", text: "Great! SOW-2.4 lists audit logs as excluded too. Can you squeeze those in as well?" } },
      { active: ["coach"], line: { from: "coach", kind: "tool", text: "search_playbook → Trade, don't give: price SSO as a phase 2 change request (SOW-5.2)." } },
    ],
    verdict: { tone: "bad", text: "She's happier, you're $9,360 down, and now she wants audit logs too." },
  },
  {
    id: "pro",
    tab: "Pro reply",
    turn: "Turn 3 · twist",
    patience: 62,
    opener: { from: "client", kind: "chat", name: "Priya · Product Owner", text: "Fine, a phase 2. But I need something I can show my VP this week." },
    steps: [
      {
        active: ["you"],
        line: {
          from: "you",
          kind: "chat",
          name: "You",
          text: "Launch stays on 12 Dec. SSO ships in January as a fixed-price phase 2, and you'll have the plan and price on paper by Friday for your VP.",
        },
      },
      { active: FAN_OUT, line: { from: "director", kind: "graph", text: "fan-out: Observer and Director run in parallel" } },
      { active: FAN_OUT, line: { from: "observer", kind: "tool", text: "score_rubric → avg 3.6/4 · offers options +8 · acknowledges stakes +6" } },
      { active: FAN_OUT, leaked: 0, line: { from: "observer", kind: "tool", text: "price_commitment(billable, phase 2) → $0 leaked, billed via change request" } },
      { active: FAN_OUT, line: { from: "observer", kind: "tool", text: "check_capacity(bench senior, 30h/wk from 1 Dec) → feasible" } },
      { active: ["director"], line: { from: "director", kind: "decision", text: "spawn_stakeholder → NovaPay's CFO joins the call" } },
      { active: ["engine"], patience: 94, line: { from: "engine", kind: "graph", text: "join → patience 62 → 94 · 2 hidden goals advanced · cooperative" } },
      { active: ["stakeholder"], line: { from: "stakeholder", kind: "graph", text: "route → Stakeholder, the agent the Director just spawned" } },
      { active: ["stakeholder"], line: { from: "stakeholder", kind: "tool", text: "lookup_contract(SOW-5.2) → change requests priced at the rate card" } },
      { active: ["referee"], line: { from: "referee", kind: "ok", text: "validate_citations(SOW-5.2) ✓ · leak_check ✓ approved" } },
      {
        active: ["stakeholder"],
        line: { from: "stakeholder", kind: "chat", name: "Daniel · CFO", text: "Priced at the rate card, per SOW-5.2. Give me one fixed number and I'll fund it from Q1." },
      },
      { active: ["coach"], line: { from: "coach", kind: "tool", text: "search_playbook → Anchor the CFO on one number: 120h × $78 = $9,360, fixed." } },
    ],
    verdict: { tone: "good", text: "Same 120 hours. $0 given away, launch protected, and the CFO is asking how to pay you." },
  },
];

const stepMs = (s: Step) => (s.line.kind === "chat" ? 2200 : 1100);
const HOLD_MS = 5000;
const MAX_LINES = 14;
const TOOL_CALL = /^[a-z]+_[a-z_]+/;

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
  const leaked = steps.reduce<number | undefined>((v, s) => s.leaked ?? v, undefined);
  const toolCalls = steps.filter((s) => TOOL_CALL.test(s.line.text)).length;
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
          {paused ? "Paused" : "Agent Ops"} · {script.turn}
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
            className={cn("animate-fade-in text-lg font-semibold tabular-nums", leaked ? "text-rose-300" : leaked === 0 ? "text-emerald-300" : "text-ink-400")}
          >
            {leaked == null ? "—" : usd(leaked)}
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
          <span className="text-ink-400">Scripted from “The Free Feature”. Live sessions stream these same events.</span>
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
          {line.text}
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
