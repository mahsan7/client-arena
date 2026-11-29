import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { AGENT_META, AGENT_RUNS, AGENT_TOOLS } from "@/lib/agentMeta";
import type { AgentName } from "@/lib/session/events";
import { tint } from "@/lib/utils";

export const metadata: Metadata = { title: "The team · ClientArena" };

const GROUPS: { title: string; blurb: string; agents: AgentName[] }[] = [
  { title: "On stage", blurb: "The people you talk to.", agents: ["client", "stakeholder"] },
  { title: "Behind the scenes", blurb: "Running the session and keeping it honest.", agents: ["director", "observer", "referee"] },
  { title: "In your corner", blurb: "Helping you get better.", agents: ["coach", "debrief"] },
  { title: "Also in the loop", blurb: "Not part of the seven, but part of every run.", agents: ["trainee", "engine"] },
];

function AgentCard({ agent }: { agent: AgentName }) {
  const meta = AGENT_META[agent];
  const tools = AGENT_TOOLS[agent] ?? [];
  const runs = AGENT_RUNS[agent];
  return (
    <div className="flex flex-col rounded-2xl border border-ink-700 bg-ink-900/70 p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl text-xl" style={{ backgroundColor: `${meta.color}22` }}>
          {meta.emoji}
        </span>
        <div>
          <div className="tint-text font-semibold" style={tint(meta.color)}>
            {meta.label}
          </div>
          {runs && <div className="text-xs text-ink-400">{runs}</div>}
        </div>
      </div>
      <p className="mt-3 flex-1 text-sm text-ink-300">{meta.role}</p>
      {tools.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1 border-t border-ink-800 pt-3">
          {tools.map((t) => (
            <code key={t} className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-sky-300">
              {t}
            </code>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AgentsPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10">
      <Badge tone="brand">7 LangGraph agents</Badge>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">The team behind every session</h1>
      <p className="mt-2 max-w-3xl text-ink-300">
        Each agent is a node in a LangGraph state graph. One plays your client, others direct the drama, score your replies, check facts, coach you and
        write your report card. During a session, the Agent Ops panel next to the chat shows every call as it happens.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/scenarios" className={buttonVariants()}>
          Watch them work live
        </Link>
        <Link href="/how-it-works" className={buttonVariants({ variant: "secondary" })}>
          See the orchestration graph →
        </Link>
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="mt-10">
          <div className="mb-4 flex items-baseline gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{g.title}</h2>
            <span className="text-sm text-ink-400">{g.blurb}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {g.agents.map((a) => (
              <AgentCard key={a} agent={a} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
