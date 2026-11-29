"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AGENT_META } from "@/lib/agentMeta";
import type { AgentName } from "@/lib/session/events";
import type { OpEntry } from "@/lib/session/reducer";
import { cn, tint } from "@/lib/utils";

type ToolRow = { tool: string; args: unknown; result?: unknown; callId: string };
type Card =
  | {
      kind: "agent";
      key: string;
      turn: number;
      agent: AgentName;
      node: string;
      label: string;
      tools: ToolRow[];
      rejections: { reason: string; draft: string }[];
      status?: "ok" | "skipped" | "error";
      summary?: string;
      durationMs?: number;
    }
  | { kind: "event"; key: string; turn: number; tone: "violet" | "amber" | "sky" | "red" | "yellow" | "neutral"; icon: string; text: string; sub?: string };

function buildCards(ops: OpEntry[]): Card[] {
  const cards: Card[] = [];
  const open = new Map<string, Extract<Card, { kind: "agent" }>>();
  const lastAgentCard = (agent: string) => {
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i];
      if (c.kind === "agent" && c.agent === agent) return c;
    }
    return undefined;
  };
  for (const e of ops) {
    switch (e.type) {
      case "agent_started": {
        const card: Card = { kind: "agent", key: `a${e.seq}`, turn: e.turn, agent: e.data.agent, node: e.data.node, label: e.data.label, tools: [], rejections: [] };
        cards.push(card);
        open.set(e.data.node, card);
        break;
      }
      case "agent_finished": {
        const card = open.get(e.data.node);
        if (card) {
          card.status = e.data.status;
          card.summary = e.data.summary;
          card.durationMs = e.data.durationMs;
          open.delete(e.data.node);
        }
        break;
      }
      case "tool_called": {
        const card = [...open.values()].reverse().find((c) => c.agent === e.data.agent) ?? lastAgentCard(e.data.agent);
        card?.tools.push({ tool: e.data.tool, args: e.data.args, callId: e.data.callId });
        break;
      }
      case "tool_result": {
        for (const c of cards) if (c.kind === "agent") for (const t of c.tools) if (t.callId === e.data.callId && t.result === undefined) t.result = e.data.result;
        break;
      }
      case "critic_rejected": {
        const card = lastAgentCard("referee");
        card?.rejections.push({ reason: e.data.reason, draft: e.data.draft });
        break;
      }
      case "director_decision":
        cards.push({ kind: "event", key: `d${e.seq}`, turn: e.turn, tone: "violet", icon: "🎬", text: `Director: ${e.data.action}`, sub: e.data.reason });
        break;
      case "twist_fired":
        cards.push({ kind: "event", key: `t${e.seq}`, turn: e.turn, tone: "amber", icon: "⚡", text: "Twist injected", sub: e.data.text });
        break;
      case "stakeholder_joined":
        cards.push({ kind: "event", key: `s${e.seq}`, turn: e.turn, tone: "sky", icon: "👔", text: `Agent spawned: ${e.data.name}`, sub: e.data.role });
        break;
      case "coach_tip":
        cards.push({ kind: "event", key: `c${e.seq}`, turn: e.turn, tone: "yellow", icon: "🎧", text: `Coach: ${e.data.technique}`, sub: e.data.tip });
        break;
      case "error":
        cards.push({ kind: "event", key: `e${e.seq}`, turn: e.turn, tone: "red", icon: "⚠️", text: `${e.data.agent} ${e.data.recovered ? "recovered" : "failed"}`, sub: e.data.message });
        break;
      case "session_ended":
        cards.push({ kind: "event", key: `x${e.seq}`, turn: e.turn, tone: "neutral", icon: "🏁", text: `Session ended: ${e.data.reason.replace("_", " ")}` });
        break;
    }
  }
  return cards;
}

const TONES = {
  violet: "border-violet-500/30 bg-violet-500/10 text-violet-200",
  amber: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  sky: "border-sky-500/30 bg-sky-500/10 text-sky-200",
  red: "border-rose-500/30 bg-rose-500/10 text-rose-200",
  yellow: "border-yellow-500/25 bg-yellow-500/5 text-yellow-100",
  neutral: "border-ink-600 bg-ink-800 text-ink-200",
};

function short(v: unknown, n = 90) {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s && s.length > n ? `${s.slice(0, n)}…` : s;
}

function ToolLine({ t }: { t: ToolRow }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-md bg-ink-950/60 px-2 py-1 font-mono text-[11px]">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-start gap-1.5 text-left">
        <span className="text-ink-400">🔧</span>
        <span className="text-sky-300">{t.tool}</span>
        <span className="truncate text-ink-400">({short(t.args, 50)})</span>
        {t.result === undefined ? <span className="ml-auto text-ink-400">…</span> : <span className="ml-auto text-emerald-400">✓</span>}
      </button>
      {open && (
        <div className="mt-1 space-y-1 border-t border-ink-800 pt-1 text-ink-300">
          <div className="whitespace-pre-wrap break-all">args: {JSON.stringify(t.args, null, 1)}</div>
          {t.result !== undefined && <div className="whitespace-pre-wrap break-all text-ink-200">→ {typeof t.result === "string" ? t.result : JSON.stringify(t.result, null, 1)}</div>}
        </div>
      )}
    </div>
  );
}

export function AgentOps({ ops, activeNodes, className, visible = true }: { ops: OpEntry[]; activeNodes: string[]; className?: string; visible?: boolean }) {
  const cards = useMemo(() => buildCards(ops), [ops]);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el && visible) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [cards.length, ops.length, visible]);

  return (
    <div ref={scroller} className={cn("space-y-1.5 overflow-y-auto px-3 py-3", className)}>
      {cards.length === 0 && <div className="py-8 text-center text-xs text-ink-400">Agent steps, tool calls and critic decisions stream here live.</div>}
      {cards.map((c, i) => {
        const header =
          i === 0 || cards[i - 1].turn !== c.turn ? (
            <div key={`h${c.key}`} className="sticky top-0 z-10 -mx-3 bg-ink-900/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400 backdrop-blur">
              {c.turn === 0 ? "Setup" : `Turn ${c.turn}`}
            </div>
          ) : null;
        if (c.kind === "event") {
          return (
            <div key={c.key} className="animate-fade-in">
              {header}
              <div className={cn("rounded-lg border px-2.5 py-1.5 text-xs", TONES[c.tone])}>
                <div className="font-medium">
                  {c.icon} {c.text}
                </div>
                {c.sub && <div className="mt-0.5 opacity-80">{c.sub}</div>}
              </div>
            </div>
          );
        }
        const meta = AGENT_META[c.agent];
        const running = !c.status && activeNodes.includes(c.node);
        return (
          <div key={c.key} className="animate-fade-in">
            {header}
            <div className={cn("rounded-lg border bg-ink-850 px-2.5 py-2 text-xs", running ? "border-brand-500/60" : "border-ink-700")}>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: meta.color, boxShadow: running ? `0 0 8px ${meta.color}` : undefined }} />
                <span className="tint-text font-medium" style={tint(meta.color)}>
                  {meta.emoji} {meta.label}
                </span>
                <span className="truncate text-ink-400">{c.label}</span>
                <span className="ml-auto shrink-0 text-[10px] text-ink-400">
                  {running ? (
                    <span className="inline-flex items-center gap-1 text-brand-300">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-brand-400" /> running
                    </span>
                  ) : c.status === "skipped" ? (
                    <span className="text-amber-300">skipped</span>
                  ) : c.status === "error" ? (
                    <span className="text-rose-300">error</span>
                  ) : c.durationMs != null ? (
                    `${(c.durationMs / 1000).toFixed(1)}s`
                  ) : null}
                </span>
              </div>
              {c.tools.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  {c.tools.map((t) => (
                    <ToolLine key={t.callId + t.tool} t={t} />
                  ))}
                </div>
              )}
              {c.rejections.map((r, i) => (
                <div key={i} className="mt-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-1.5 text-rose-200">
                  <div className="font-medium">✋ Critic rejected the draft and sent it back for a rewrite</div>
                  <div className="mt-0.5 opacity-90">{r.reason}</div>
                  <div className="mt-1 italic text-rose-300/70 line-through decoration-rose-400/40">“{short(r.draft, 140)}”</div>
                </div>
              ))}
              {c.summary && <div className="mt-1 text-ink-300">{c.summary}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
