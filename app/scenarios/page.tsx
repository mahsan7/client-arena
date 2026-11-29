import type { Metadata } from "next";
import Link from "next/link";
import { SCENARIOS } from "@/data/scenarios";
import { ScenarioCard } from "@/components/ScenarioCard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Showdowns · ClientArena" };

const LEVELS = [
  { slug: "warmup", difficulty: 1, title: "Warm-up", blurb: "A cooperative client and a clear path. Good for a first run." },
  { slug: "intermediate", difficulty: 2, title: "Intermediate", blurb: "Competing pressures and a client who won't show their hand." },
  { slug: "hard", difficulty: 3, title: "Hard", blurb: "High stakes, low patience, and a twist that changes the conversation." },
] as const;

type LevelSlug = (typeof LEVELS)[number]["slug"];

function DifficultyBars({ difficulty, active }: { difficulty: number; active?: boolean }) {
  return (
    <span className="flex gap-0.5" aria-hidden>
      {[1, 2, 3].map((d) => (
        <span
          key={d}
          className={cn("h-1.5 w-3 rounded-full", d <= difficulty ? (active ? "bg-brand-400" : "bg-brand-500/70") : "bg-ink-700")}
        />
      ))}
    </span>
  );
}

export default async function ScenariosPage({ searchParams }: { searchParams: Promise<{ level?: string | string[] }> }) {
  const { level: rawLevel } = await searchParams;
  const selected = LEVELS.find((l) => l.slug === rawLevel)?.slug as LevelSlug | undefined;
  const visibleLevels = selected ? LEVELS.filter((l) => l.slug === selected) : LEVELS;

  const tabs = [
    { slug: undefined, title: "All", difficulty: 0, count: SCENARIOS.length },
    ...LEVELS.map((l) => ({
      slug: l.slug,
      title: l.title,
      difficulty: l.difficulty,
      count: SCENARIOS.filter((s) => s.difficulty === l.difficulty).length,
    })),
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Choose your showdown</h1>
          <p className="mt-4 max-w-3xl text-balance text-lg font-medium text-ink-100 sm:text-xl">
            Three minutes, one difficult client, and{" "}
            <span className="bg-gradient-to-r from-brand-300 via-brand-400 to-violet-400 bg-clip-text text-transparent">a price on every word you say.</span>
          </p>
          <p className="mt-1.5 max-w-3xl text-pretty text-ink-300">
            Take the call yourself, or watch the <span className="font-medium text-emerald-300">Pro</span> and{" "}
            <span className="font-medium text-rose-300">Rookie</span> bots handle it and compare the bill.
          </p>
          <p className="mt-3 max-w-2xl text-sm text-ink-400">
            {SCENARIOS.length} real software-services situations. Made-up companies. Max 6 turns, about 3 minutes each.
          </p>
        </div>
        <Link href="/history" className="text-sm text-brand-300 hover:text-brand-200">
          Replay past sessions →
        </Link>
      </div>

      <div className="sticky top-14 z-30 -mx-4 mt-8 border-b border-ink-800/80 bg-ink-950/85 px-4 py-3 backdrop-blur-md">
        <nav aria-label="Filter by difficulty" className="flex gap-1 overflow-x-auto rounded-xl border border-ink-700 bg-ink-900 p-1 sm:inline-flex">
          {tabs.map((t) => {
            const active = t.slug === selected;
            return (
              <Link
                key={t.title}
                href={t.slug ? `/scenarios?level=${t.slug}` : "/scenarios"}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-ink-700 text-ink-100" : "text-ink-400 hover:bg-ink-800 hover:text-ink-200",
                )}
              >
                {t.difficulty > 0 && <DifficultyBars difficulty={t.difficulty} active={active} />}
                {t.title}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                    active ? "bg-ink-900 text-ink-200" : "bg-ink-800 text-ink-400",
                  )}
                >
                  {t.count}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {visibleLevels.map((level) => {
        const items = SCENARIOS.filter((s) => s.difficulty === level.difficulty);
        if (items.length === 0) return null;
        return (
          <section key={level.slug} id={level.slug} className="mt-8 scroll-mt-32">
            <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
              <DifficultyBars difficulty={level.difficulty} active />
              <h2 className="text-xl font-semibold tracking-tight">{level.title}</h2>
              <span className="text-sm text-ink-400">
                {items.length} showdown{items.length === 1 ? "" : "s"} · {level.blurb}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {items.map((s) => (
                <ScenarioCard key={s.id} scenario={s} />
              ))}
            </div>
          </section>
        );
      })}

      {selected && (
        <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-ink-800 pt-6 text-sm text-ink-400">
          <span>More showdowns:</span>
          {LEVELS.filter((l) => l.slug !== selected).map((l) => (
            <Link key={l.slug} href={`/scenarios?level=${l.slug}`} className="text-brand-300 hover:text-brand-200">
              {l.title} ({SCENARIOS.filter((s) => s.difficulty === l.difficulty).length}) →
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
