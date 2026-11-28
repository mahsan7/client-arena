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
import { PatienceBar, XRay } from "./XRay";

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
  const [showGraph, setShowGraph] = useState(true);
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
        <div className="ml-auto flex items-center gap-3">
          <Switch checked={xray} onChange={onXray} label="X-Ray" />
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
        <Card className={cn("min-h-0 flex-col overflow-hidden", mobileTab === "case" ? "flex" : "hidden lg:flex")}>
          <CardHeader>
            <CardTitle>📁 Case File</CardTitle>
          </CardHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <CaseFile scenario={scenario} documents={state.documents} />
          </div>
        </Card>

        <Card className={cn("min-h-0 flex-col overflow-hidden", mobileTab === "chat" ? "flex" : "hidden lg:flex")}>
          {xray && (
            <div className="border-b border-ink-800 px-4 py-2 lg:hidden">
              <PatienceBar value={state.patience} delta={state.patienceDelta} />
            </div>
          )}
          <ChatPane scenario={scenario} state={state} live={live} />
        </Card>

        <Card className={cn("min-h-0 flex-col overflow-hidden", mobileTab === "ops" ? "flex" : "hidden lg:flex")}>
          {xray ? (
            <>
              <CardHeader className="border-brand-500/30 bg-brand-500/5">
                <CardTitle className="text-brand-300">🩻 X-Ray · backstage state</CardTitle>
              </CardHeader>
              <div className="max-h-[38%] shrink-0 overflow-y-auto border-b border-ink-800">
                <XRay state={state} scenario={scenario} />
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onXray(true)}
              className="cursor-pointer border-b border-ink-800 px-4 py-2 text-left text-xs text-ink-400 hover:text-brand-300"
            >
              🩻 Turn on X-Ray to see the client&apos;s hidden patience, goals and triggers.
            </button>
          )}
          <CardHeader>
            <CardTitle>🛰️ Agent Ops · live</CardTitle>
            <button type="button" onClick={() => setShowGraph(!showGraph)} className="cursor-pointer text-[11px] text-ink-400 hover:text-ink-200">
              {showGraph ? "Hide graph" : "Show graph"}
            </button>
          </CardHeader>
          {showGraph && (
            <div className="shrink-0 border-b border-ink-800 bg-ink-950/40 px-2 py-2">
              <GraphDiagram code={mermaid} active={state.activeNodes} visited={visited} className="max-h-[260px] [&_svg]:max-h-[250px]" />
            </div>
          )}
          <AgentOps ops={state.ops} activeNodes={state.activeNodes} className="min-h-0 flex-1" />
        </Card>
      </div>
    </div>
  );
}
