import Link from "next/link";
import { SCENARIOS } from "@/data/scenarios";
import { Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { ScenarioCard } from "@/components/ScenarioCard";
import { AGENT_META } from "@/lib/agentMeta";
import type { AgentName } from "@/lib/session/events";
import { tint } from "@/lib/utils";

const HOME_SCENARIO_COUNT = 4;
const HOME_AGENTS: AgentName[] = ["director", "client", "stakeholder", "observer", "referee", "coach", "debrief"];

export default function Home() {
  return (
    <div className="mx-auto max-w-[1400px] px-4">
      <section className="grid gap-10 py-14 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:py-20">
        <div>
          <Link href="/agents" className="mb-5 inline-block transition-opacity hover:opacity-80">
            <Badge tone="brand">7 LangGraph agents · hidden agendas · dollar outcomes</Badge>
          </Link>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            A flight simulator for <span className="text-brand-400">client conversations</span>.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-300">
            Negotiate with an AI client who has a hidden agenda, a patience level and red lines, while a team of agents directs, coaches, referees and
            scores you. Then see how much of the account you <span className="text-emerald-300">saved</span>,{" "}
            <span className="text-rose-300">lost</span> or <span className="text-amber-300">gave away for free</span>.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/play/free-feature" className={buttonVariants({ size: "lg" })}>
              Start a showdown
            </Link>
            <Link href="/play/free-feature?mode=watch-pro" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              Watch a Pro handle it
            </Link>
            <Link href="/how-it-works" className={buttonVariants({ size: "lg", variant: "ghost" })}>
              How it works →
            </Link>
          </div>
        </div>
        <div className="rounded-2xl border border-ink-700 bg-ink-900/70 p-5 shadow-2xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">Every session ends with</div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="text-xs text-emerald-300">Account retained</div>
              <div className="mt-1 text-2xl font-semibold text-emerald-200 sm:text-3xl">$180,000</div>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="text-xs text-amber-300">Margin leaked</div>
              <div className="mt-1 text-2xl font-semibold text-amber-200 sm:text-3xl">$9,360</div>
            </div>
          </div>
          <div className="mt-4 space-y-2 text-sm text-ink-300">
            <p>
              <span className="text-ink-100">The problem:</span> the conversations that keep or lose accounts (scope creep, outages, discount demands, bad
              news) are learned on real clients, by trial and error.
            </p>
            <p>
              <span className="text-ink-100">The fix:</span> unlimited, realistic practice, with a report card managers can coach from.
            </p>
          </div>
        </div>
      </section>

      <section id="scenarios" className="scroll-mt-20 pb-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Pick your showdown</h2>
            <p className="mt-1 text-sm text-ink-400">Real software-services situations. Made-up companies. Max 6 turns, about 3 minutes.</p>
          </div>
          <Link href="/history" className="text-sm text-brand-300 hover:text-brand-200">
            Replay past sessions →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SCENARIOS.slice(0, HOME_SCENARIO_COUNT).map((s) => (
            <ScenarioCard key={s.id} scenario={s} />
          ))}
        </div>
        <div className="mt-6 flex justify-center">
          <Link href="/scenarios" className={buttonVariants({ variant: "secondary" })}>
            Explore all showdowns →
          </Link>
        </div>
      </section>

      <section id="agents" className="scroll-mt-20 pb-14">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-tight">The team behind every session</h2>
          <p className="mt-1 text-sm text-ink-400">
            Each agent is a node in a LangGraph state graph. During a session, the Agent Ops panel shows every call as it happens.{" "}
            <Link href="/scenarios" className="text-brand-300 hover:text-brand-200">
              Watch them work live →
            </Link>
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {HOME_AGENTS.map((a) => {
            const meta = AGENT_META[a];
            return (
              <Link
                key={a}
                href="/agents"
                className="rounded-xl border border-ink-700 bg-ink-900/70 p-4 transition-colors hover:border-ink-600 hover:bg-ink-900"
              >
                <div className="tint-text font-semibold" style={tint(meta.color)}>
                  <span className="mr-2">{meta.emoji}</span>
                  {meta.label}
                </div>
                <p className="mt-2 text-sm text-ink-300">{meta.role}</p>
              </Link>
            );
          })}
          <Link
            href="/how-it-works"
            className="flex items-center justify-center rounded-xl border border-dashed border-ink-700 p-4 text-sm text-ink-300 transition-colors hover:border-ink-500 hover:text-ink-100"
          >
            See the live orchestration graph →
          </Link>
        </div>
      </section>
    </div>
  );
}
