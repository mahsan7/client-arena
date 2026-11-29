import type { Metadata } from "next";
import Link from "next/link";
import { SCENARIOS } from "@/data/scenarios";
import { ScenarioCard } from "@/components/ScenarioCard";

export const metadata: Metadata = { title: "Showdowns · ClientArena" };

const LEVELS = [
  { difficulty: 1, title: "Warm-up", blurb: "A cooperative client and a clear path. Good for a first run." },
  { difficulty: 2, title: "Intermediate", blurb: "Competing pressures and a client who won't show their hand." },
  { difficulty: 3, title: "Hard", blurb: "High stakes, low patience, and a twist that changes the conversation." },
] as const;

export default function ScenariosPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Choose your showdown</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-400">
            {SCENARIOS.length} real software-services situations. Made-up companies. Max 6 turns, about 3 minutes each.
          </p>
        </div>
        <Link href="/history" className="text-sm text-brand-300 hover:text-brand-200">
          Replay past sessions →
        </Link>
      </div>

      {LEVELS.map((level) => {
        const items = SCENARIOS.filter((s) => s.difficulty === level.difficulty);
        if (items.length === 0) return null;
        return (
          <section key={level.difficulty} className="mt-10">
            <div className="mb-4 flex items-baseline gap-3">
              <h2 className="text-xl font-semibold tracking-tight">{level.title}</h2>
              <span className="text-sm text-ink-400">{level.blurb}</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {items.map((s) => (
                <ScenarioCard key={s.id} scenario={s} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
