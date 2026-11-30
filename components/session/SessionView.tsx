"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Avatar, Badge, Card, CardHeader, CardTitle, Switch, Tabs } from "@/components/ui/primitives";
import type { SessionState } from "@/lib/session/reducer";
import type { Scenario } from "@/lib/types";
import { cn, usd } from "@/lib/utils";
import { AgentOps } from "./AgentOps";
import { CaseFile } from "./CaseFile";
import { ChatPane, type LiveControls } from "./ChatPane";
import { GraphDiagram } from "./GraphDiagram";
import { PatienceBar, XRay, XRaySummary } from "./XRay";
import { NODE_LABELS } from "@/lib/agentMeta";
import { SessionTour } from "@/components/tour/tours";

function PanelToggle({ open, onToggle, title, summary, tone }: { open: boolean; onToggle: () => void; title: string; summary?: ReactNode; tone?: "brand" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={cn(
        "flex w-full shrink-0 cursor-pointer items-center gap-2 border-b border-ink-800 px-4 py-2 text-left hover:bg-ink-800/40",
        tone === "brand" && "bg-brand-500/5",
      )}
    >
      <span className={cn("text-[10px] text-ink-400 transition-transform", open && "rotate-90")}>▶</span>
      <span className={cn("shrink-0 text-xs font-semibold uppercase tracking-wide", tone === "brand" ? "text-brand-300" : "text-ink-300")}>{title}</span>
      <span className="ml-auto min-w-0">{summary}</span>
    </button>
  );
}

const MODE_LABEL = { play: "Play", "watch-rookie": "Watch · Rookie", "watch-pro": "Watch · Pro" } as const;

export function SessionView({
  scenario,
  state,
  mermaid,
  live,
  xray,
  onXray,
  topBar,
  badges,
}: {
  scenario: Scenario;
  state: SessionState;
  mermaid: string;
  live?: LiveControls;
  xray: boolean;
  onXray: (v: boolean) => void;
  topBar?: ReactNode;
  badges?: ReactNode;
}) {
  const [mobileTab, setMobileTab] = useState<"chat" | "case" | "ops">("chat");
  const [opsTab, setOpsTab] = useState<"ops" | "graph">("ops");
  const [xrayOpen, setXrayOpen] = useState(true);
  const changeXray = (v: boolean) => {
    onXray(v);
    if (v) setXrayOpen(true);
  };
  const running = state.activeNodes.length > 0;
  const activeLabels = state.activeNodes.map((n) => NODE_LABELS[n] ?? n);
  const visited = useMemo(
    () => [...new Set(state.ops.filter((o) => o.type === "agent_started" && o.turn === state.turn).map((o) => (o.type === "agent_started" ? o.data.node : "")))],
    [state.ops, state.turn],
  );
  const sh = state.activeStakeholder && scenario.twist.stakeholder;

  return (
    <div className="mx-auto flex h-[calc(100dvh-3.5rem-var(--banner-h,0px))] max-w-[1600px] flex-col px-2 pb-2 sm:px-4">
      <div className="flex flex-wrap items-center gap-3 py-2.5">
        <div className="flex -space-x-2">
          <Avatar initials={scenario.client.initials} color={scenario.client.color} size={34} />
          {sh && <Avatar initials={sh.initials} color={sh.color} size={34} />}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{scenario.title}</div>
          <div className="truncate text-xs text-ink-400">
            {scenario.client.name}
            {sh ? ` + ${sh.name}` : ""} · {scenario.company} · {usd(scenario.accountValue)}/yr
          </div>
        </div>
        <Badge tone="neutral">Turn {Math.min(state.turn, 6)}/6</Badge>
        <Badge tone={state.mode === "play" ? "brand" : "sky"}>{MODE_LABEL[state.mode]}</Badge>
        {badges}
        <div data-tour="xray" className="ml-auto flex items-center gap-3">
          <Switch checked={xray} onChange={changeXray} label="X-Ray" />
        </div>
      </div>
      {topBar}

      <div className="mb-2 lg:hidden">
        <Tabs
          value={mobileTab}
          onChange={setMobileTab}
          items={[
            { value: "chat", label: "Chat" },
            { value: "case", label: "Case File" },
            { value: "ops", label: "Agent Ops" },
          ]}
        />
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[300px_minmax(0,1fr)_400px]">
        <Card data-tour="case-file" className={cn("min-h-0 flex-col overflow-hidden", mobileTab === "case" ? "flex" : "hidden lg:flex")}>
          <CardHeader>
            <CardTitle>📁 Case File</CardTitle>
          </CardHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <CaseFile scenario={scenario} documents={state.documents} />
          </div>
        </Card>

        <Card data-tour="chat" className={cn("min-h-0 flex-col overflow-hidden", mobileTab === "chat" ? "flex" : "hidden lg:flex")}>
          {xray && (
            <div className="border-b border-ink-800 px-4 py-2 lg:hidden">
              <PatienceBar value={state.patience} delta={state.patienceDelta} />
            </div>
          )}
          <ChatPane scenario={scenario} state={state} live={live} />
        </Card>

        <Card data-tour="agent-ops" className={cn("min-h-0 flex-col overflow-hidden", mobileTab === "ops" ? "flex" : "hidden lg:flex")}>
          {/* X-Ray stays pinned on top; Agent Ops and Graph share the rest of the column via tabs. */}
          {xray ? (
            <PanelToggle
              open={xrayOpen}
              onToggle={() => setXrayOpen(!xrayOpen)}
              title="🩻 X-Ray · backstage"
              tone="brand"
              summary={xrayOpen ? undefined : <XRaySummary state={state} />}
            />
          ) : (
            <button
              type="button"
              onClick={() => changeXray(true)}
              className="cursor-pointer border-b border-ink-800 px-4 py-2 text-left text-xs text-ink-400 hover:text-brand-300"
            >
              🩻 Turn on X-Ray to see the client&apos;s hidden patience, goals and triggers.
            </button>
          )}
          {xray && xrayOpen && (
            <div className="max-h-[38%] shrink-0 overflow-y-auto border-b border-ink-800">
              <XRay state={state} scenario={scenario} />
            </div>
          )}

          <div role="tablist" className="flex shrink-0 items-stretch border-b border-ink-800">
            {(
              [
                { value: "ops", label: "🛰️ Agent Ops · live" },
                { value: "graph", label: "🕸️ Graph" },
              ] as const
            ).map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={opsTab === t.value}
                onClick={() => setOpsTab(t.value)}
                className={cn(
                  "flex flex-1 cursor-pointer items-center justify-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors",
                  opsTab === t.value ? "border-brand-400 bg-brand-500/5 text-brand-300" : "border-transparent text-ink-400 hover:text-ink-200",
                )}
              >
                {t.label}
                {running && <span className="h-1.5 w-1.5 animate-ping rounded-full bg-brand-400" />}
              </button>
            ))}
          </div>
          {/* Always rendered at a fixed height: mounting/unmounting this row on every step resized the pane and made the graph rescale. */}
          <div className="flex h-7 shrink-0 items-center gap-1.5 truncate border-b border-ink-800 px-4 text-[11px]">
            <span className="text-ink-400">{running ? "Running:" : "Idle"}</span>
            {running && <span className="truncate text-brand-300">{activeLabels.join(" · ")}</span>}
          </div>

          <AgentOps ops={state.ops} activeNodes={state.activeNodes} visible={opsTab === "ops"} className={cn("min-h-0 flex-1", opsTab !== "ops" && "hidden")} />
          {/* The diagram is scaled to fit the pane (never vertically centred, which clips the top); if the pane is very short it scrolls instead. */}
          <div className={cn("min-h-0 flex-1 overflow-auto bg-ink-950/40 p-3", opsTab === "graph" ? "block" : "hidden")}>
            <GraphDiagram code={mermaid} active={state.activeNodes} visited={visited} className="h-full min-h-[340px] w-full [&_svg]:!h-full [&_svg]:!max-w-full [&_svg]:w-full" />
          </div>
        </Card>
      </div>
      <SessionTour />
    </div>
  );
}
