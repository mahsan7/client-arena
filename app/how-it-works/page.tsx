import Link from "next/link";
import { GraphDiagram } from "@/components/session/GraphDiagram";
import { Badge, Card, CardHeader, CardTitle } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { AGENT_META } from "@/lib/agentMeta";
import { graphMermaid } from "@/lib/graph/mermaid";
import type { AgentName } from "@/lib/session/events";

export const metadata = { title: "How it works · ClientArena" };

const TOOLS: Record<string, string[]> = {
  director: ["inject_twist", "spawn_stakeholder", "end_session"],
  client: ["lookup_contract", "check_project_log", "request_escalation"],
  stakeholder: ["lookup_contract", "check_project_log", "request_escalation"],
  observer: ["score_rubric", "price_commitment", "check_capacity"],
  referee: ["validate_citations", "leak_check"],
  coach: ["search_playbook"],
  debrief: ["compute_outcome"],
  trainee: [],
};

const RUNS: Record<string, string> = {
  director: "Start + every turn",
  client: "Every turn",
  stakeholder: "After the twist",
  observer: "Every turn",
  referee: "Every turn",
  coach: "After each client reply",
  debrief: "End of session",
  trainee: "Watch mode",
};

export default async function HowItWorks() {
  const g = await graphMermaid();
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <div>
        <Badge tone="brand">For judges</Badge>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">How ClientArena works</h1>
        <p className="mt-3 max-w-3xl text-ink-300">
          Each session is run by a team of agents orchestrated with <b className="text-ink-100">LangGraph.js</b> state graphs. Every diagram on this page is
          generated at runtime from the compiled graphs with <code className="rounded bg-ink-800 px-1 text-xs">graph.getGraphAsync().drawMermaid()</code>, so
          it is the real orchestration, not a drawing of it. The session view highlights the running node live.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/play/free-feature?mode=watch-pro" className={buttonVariants()}>
            Watch it run live
          </Link>
          <Link href="/history" className={buttonVariants({ variant: "secondary" })}>
            Replay a saved session
          </Link>
        </div>
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>turnGraph: one trainee turn</CardTitle>
            <span className="text-[11px] text-ink-400">solid = fixed edge · dotted = conditional</span>
          </CardHeader>
          <div className="p-4">
            <GraphDiagram code={g.turn} className="[&_svg]:max-h-[520px]" />
          </div>
        </Card>
        <div className="space-y-3 text-sm text-ink-300">
          <h2 className="text-lg font-semibold text-ink-100">One turn, step by step</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <b className="text-ink-100">Observer ‖ Director</b> run in parallel (fan-out from START). The Observer scores the reply on a 5-skill rubric,
              detects triggers, goal progress and every promise. The Director decides: continue, inject a twist, spawn a stakeholder, or end.
            </li>
            <li>
              <b className="text-ink-100">patienceEngine</b> (plain code, no LLM) joins both branches and computes the new patience and mood.
            </li>
            <li>
              A conditional edge routes to the <b className="text-ink-100">Client</b> or the dynamically spawned <b className="text-ink-100">Stakeholder</b>,
              who reply in character and may call tools to look up the contract or the project log.
            </li>
            <li>
              The <b className="text-ink-100">Referee</b> runs code checks first (do cited clause IDs exist? did hidden phrases leak?) and only calls the LLM if
              something looks off, such as a prompt-injection attempt. On rejection it routes back for <b className="text-ink-100">one</b> rewrite (a capped
              critic loop).
            </li>
            <li>
              The <b className="text-ink-100">Coach</b> searches the playbook and whispers the next move.
            </li>
          </ol>
          <p>
            Patterns used: <b className="text-ink-100">pipeline</b>, <b className="text-ink-100">parallel</b> with a join, <b className="text-ink-100">critic loop</b>{" "}
            and <b className="text-ink-100">dynamic agent spawning</b>.
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold tracking-tight">The agent roster</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-ink-700">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-ink-900 text-left text-[11px] uppercase tracking-wider text-ink-400">
              <tr>
                <th className="px-4 py-2">Agent</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Tools</th>
                <th className="px-4 py-2">Runs</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(TOOLS) as AgentName[]).map((a) => (
                <tr key={a} className="border-t border-ink-800">
                  <td className="px-4 py-2.5 font-medium" style={{ color: AGENT_META[a].color }}>
                    {AGENT_META[a].emoji} {AGENT_META[a].label}
                  </td>
                  <td className="px-4 py-2.5 text-ink-300">{AGENT_META[a].role}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {TOOLS[a].length ? TOOLS[a].map((t) => <code key={t} className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-sky-300">{t}</code>) : <span className="text-ink-400">none</span>}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-ink-400">{RUNS[a]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-ink-400">
          Tools are plain TypeScript functions over the scenario&apos;s made-up data, wrapped with LangChain&apos;s <code>tool()</code> and bound with{" "}
          <code>bindTools</code>. Each agent&apos;s final answer is itself a tool call validated by a zod schema. If a model doesn&apos;t support native tool
          calling, the same loop falls back to a JSON tool protocol. Every call streams to the Agent Ops panel.
        </p>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>startGraph</CardTitle>
          </CardHeader>
          <div className="p-4">
            <GraphDiagram code={g.start} className="[&_svg]:max-h-[320px]" />
          </div>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>debriefGraph</CardTitle>
          </CardHeader>
          <div className="p-4">
            <GraphDiagram code={g.debrief} className="[&_svg]:max-h-[320px]" />
          </div>
        </Card>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <Card className="p-5 text-sm text-ink-300">
          <h3 className="text-base font-semibold text-ink-100">Mood and outcome are computed in code</h3>
          <p className="mt-2">They aren&apos;t chosen by the LLM, so they&apos;re explainable, testable and consistent.</p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-ink-950 p-3 text-[12px] text-ink-200">{`delta = (avgRubric − 2) × 6
      + Σ trigger deltas
      + 8 × goalsAdvanced        // clamp 0–100

mood: 70+ cooperative · 40–69 guarded
      15–39 angry · <15 ready to walk

Lost    if patience = 0 or a red line is crossed
Saved   if all primary goals met and patience ≥ 40
At risk otherwise
retained = accountValue × {1, 0.5, 0}
leaked   = Σ price_commitment(c)`}</pre>
        </Card>
        <Card className="p-5 text-sm text-ink-300">
          <h3 className="text-base font-semibold text-ink-100">Event-sourced sessions</h3>
          <p className="mt-2">
            Everything that happens is an event: agent steps, tool calls, critic rejections, twists, state snapshots, the debrief. The screen is rebuilt by a
            pure reducer, <code>applyEvent(state, event)</code>, both live and in replay. Only the event source differs:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-ink-950 p-3 text-[12px] text-ink-200">{`LIVE    LangGraph → events ─┬─ NDJSON → reducer → UI
                            └─ SessionStore (Postgres / JSON)
REPLAY  GET /api/sessions/[id] → reducer → UI   (no AI calls)`}</pre>
          <p className="mt-3">
            A replay is guaranteed to show exactly what the player saw. Tests prove a replay never touches a model route, and that replaying a saved session
            ends in the same state as the live run.
          </p>
        </Card>
      </section>
    </div>
  );
}
